import { type Document, linkedId } from "../../models";
import {
  type Acknowledgment,
  type Csaf,
  type Note,
  NoteCategory,
  parseCsaf,
  type Remediation,
  RemediationCategory,
  type Score,
  type Vulnerability,
} from "./csaf";
import { productNames } from "./product-names";

export const ID_PREFIX = "siemens";
const HTML_ROOT = "https://cert-portal.siemens.com/productcert/html";

/** Remediations that apply to a CVE as a whole, not to single products. */
const CVE_WIDE = new Set([
  RemediationCategory.Mitigation,
  RemediationCategory.Workaround,
]);

/** Turns one raw advisory into a document, in the layout of Siemens's own pages. */
export function render(raw: Uint8Array): Document {
  const csaf = parseCsaf(raw);
  const { title, tracking } = csaf.document;
  const sections = [
    renderOverview(csaf),
    ...csaf.vulnerabilities.map(renderCve),
    renderProducts(csaf),
    ...renderAcknowledgments(csaf.document.acknowledgments),
  ];
  const markdown = sections.join("\n\n");
  return {
    id: linkedId(ID_PREFIX, tracking.id),
    title,
    source: htmlUrl(tracking.id),
    updated: tracking.current_release_date,
    raw,
    processedMarkdown: `${markdown}\n`,
  };
}

/** The human-readable page: SSA-100665 is at .../html/ssa-100665.html. */
function htmlUrl(advisoryId: string): string {
  const page = advisoryId.toLowerCase();
  return `${HTML_ROOT}/${page}.html`;
}

function renderOverview(csaf: Csaf): string {
  const summary = textOf(csaf.document.notes, [NoteCategory.Summary]);
  const { initial_release_date, current_release_date } = csaf.document.tracking;
  const published = isoDay(initial_release_date);
  const updated = isoDay(current_release_date);
  const dates = `Published on ${published}, last updated on ${updated}.`;
  return `## Overview\n\n${summary}\n\n${dates}`;
}

/** "2026-01-02" */
function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** A CVE's section: CWE, description, then its mitigations and workarounds. */
function renderCve(vulnerability: Vulnerability): string {
  const { cve, cwe, notes, remediations } = vulnerability;
  const description = textOf(notes, [
    NoteCategory.Description,
    NoteCategory.Summary,
  ]);
  const paragraphs = [`## ${cve}`, `${cwe.id} ${cwe.name}`, description];

  const advice = remediations.filter(isCveWide).map(remediationLine);
  if (advice.length > 0) {
    const items = unique(advice).map((line) => `- ${line}`);
    paragraphs.push(items.join("\n"));
  }
  return paragraphs.join("\n\n");
}

/** One line per product: its versions, which CVEs affect it, its own fixes. */
function renderProducts(csaf: Csaf): string {
  const names = productNames(csaf.product_tree);
  const statuses = statusesByProduct(csaf.vulnerabilities);
  const fixes = fixesByProduct(csaf.vulnerabilities);

  const lines = [...statuses].map(([productId, productStatuses]) => {
    const name = names.get(productId);
    if (name === undefined) {
      throw new Error(`Product ${productId} is not in the product tree`);
    }
    const productFixes = unique(fixes.get(productId) ?? []);
    const cells = [name, productStatuses.join(", "), ...productFixes];
    const row = cells.join(" | ");
    return `- ${row}`;
  });
  const list = unique(lines).sort().join("\n");
  return `## Products\n\n${list}`;
}

/** Who found the vulnerabilities; no section when the advisory names nobody. */
function renderAcknowledgments(acknowledgments: Acknowledgment[]): string[] {
  if (acknowledgments.length === 0) {
    return [];
  }
  const list = acknowledgments.map(acknowledgmentLine).join("\n");
  return [`## Acknowledgments\n\n${list}`];
}

/** "- Ada Lovelace, Alan Turing (Example Labs): coordinated disclosure" */
function acknowledgmentLine(acknowledgment: Acknowledgment): string {
  const { names, organization, summary } = acknowledgment;
  const people = names.join(", ");
  const finder =
    people && organization
      ? `${people} (${organization})`
      : people || organization;
  const parts = [finder, summary].filter(Boolean);
  const line = oneLine(parts.join(": "));
  return `- ${line}`;
}

/** Product id to "affected by CVE-x (CVSS ...)" and "not affected by CVE-y". */
function statusesByProduct(
  vulnerabilities: Vulnerability[],
): Map<string, string[]> {
  const statuses = new Map<string, string[]>();
  for (const { cve, product_status, scores } of vulnerabilities) {
    for (const productId of product_status.known_affected) {
      const score = scores.findLast((s) => s.products.includes(productId));
      const cvss = score ? cvssSuffix(score) : "";
      append(statuses, productId, `affected by ${cve}${cvss}`);
    }
    for (const productId of product_status.known_not_affected) {
      append(statuses, productId, `not affected by ${cve}`);
    }
  }
  return statuses;
}

/** Product id to its own remediations, without the CVE-wide ones. */
function fixesByProduct(
  vulnerabilities: Vulnerability[],
): Map<string, string[]> {
  const fixes = new Map<string, string[]>();
  const remediations = vulnerabilities.flatMap((v) => v.remediations);
  for (const remediation of remediations) {
    if (isCveWide(remediation)) {
      continue;
    }
    const fix = remediationLine(remediation);
    for (const productId of remediation.product_ids) {
      append(fixes, productId, fix);
    }
  }
  return fixes;
}

function isCveWide(remediation: Remediation): boolean {
  return CVE_WIDE.has(remediation.category);
}

/** "vendor_fix: Update to V2" */
function remediationLine(remediation: Remediation): string {
  const details = oneLine(remediation.details);
  return `${remediation.category}: ${details}`;
}

/** A list item must stay on one line: the chunker splits at line breaks. */
function oneLine(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/** " (CVSS 7.0 HIGH)" */
function cvssSuffix(score: Score): string {
  const { baseScore, baseSeverity } = score.cvss_v3;
  const points = baseScore.toFixed(1);
  return ` (CVSS ${points} ${baseSeverity})`;
}

/** The text of the notes in these categories, one paragraph per note. */
function textOf(notes: Note[], categories: NoteCategory[]): string {
  return notes
    .filter((note) => categories.includes(note.category))
    .map((note) => note.text.replaceAll("\r\n", "\n").trim())
    .map(escapeHeadings)
    .join("\n\n");
}

/** A line of Siemens's text that starts with "# " is not a heading of ours. */
function escapeHeadings(text: string): string {
  return text.replace(/^(?=#{1,6} )/gm, "\\");
}

function append(
  lists: Map<string, string[]>,
  key: string,
  value: string,
): void {
  const list = lists.get(key);
  if (list) {
    list.push(value);
  } else {
    lists.set(key, [value]);
  }
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
