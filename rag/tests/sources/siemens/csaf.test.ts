import { expect, test } from "vitest";
import { parseCsaf, Severity } from "../../../src/sources/siemens/csaf";

function advisory() {
  return {
    document: {
      csaf_version: "2.0",
      title: "Memory Leak in Example Controller",
      tracking: {
        id: "SSA-000001",
        initial_release_date: "2026-01-01T00:00:00.000Z",
        current_release_date: "2026-01-13T00:00:00Z",
      },
      notes: [{ category: "summary", text: "A made-up advisory." }],
    },
    product_tree: {
      branches: [
        {
          category: "vendor",
          name: "Example",
          branches: [
            {
              category: "product_version_range",
              name: "vers:intdot/<2.0",
              product: { product_id: "1", name: "Example Controller" },
            },
          ],
        },
      ],
    },
    vulnerabilities: [
      {
        cve: "CVE-2026-0001",
        cwe: { id: "CWE-125", name: "Out-of-bounds Read" },
        notes: [{ category: "summary", text: "It leaks memory." }],
        product_status: { known_affected: ["1"] },
        scores: [
          {
            cvss_v3: { baseScore: 7.5, baseSeverity: "HIGH" },
            products: ["1"],
          },
        ],
      },
    ],
  };
}

function parse(json: object) {
  const text = JSON.stringify(json);
  return parseCsaf(new TextEncoder().encode(text));
}

test("reads an advisory", () => {
  const csaf = parse(advisory());

  const release = csaf.document.tracking.current_release_date;
  expect(release).toEqual(new Date("2026-01-13T00:00:00Z"));
  const leaf = csaf.product_tree.branches[0]?.branches[0];
  expect(leaf?.product?.name).toBe("Example Controller");
  const vulnerability = csaf.vulnerabilities[0];
  expect(vulnerability?.scores[0]?.cvss_v3.baseSeverity).toBe(Severity.High);
  expect(vulnerability?.remediations).toEqual([]);
});

test("rejects another CSAF version", () => {
  const json = advisory();
  json.document.csaf_version = "2.1";

  expect(() => parse(json)).toThrow("csaf_version");
});

test("rejects a product status it does not model", () => {
  const json = advisory();
  const status = { under_investigation: ["1"] };
  Object.assign(json.vulnerabilities[0]?.product_status ?? {}, status);

  expect(() => parse(json)).toThrow("under_investigation");
});

test("rejects an unknown category", () => {
  const json = advisory();
  json.document.notes = [{ category: "gossip", text: "" }];

  expect(() => parse(json)).toThrow("category");
});
