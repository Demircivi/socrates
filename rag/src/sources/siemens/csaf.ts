/**
 * The CSAF 2.0 data the Siemens render uses, deliberately minimal.
 *
 * A field is added when the render needs it. Where unmodeled data would be lost
 * silently (product status, product tree), unknown fields are an error instead.
 */

import { z } from "zod";

export enum NoteCategory {
  Description = "description",
  Details = "details",
  Faq = "faq",
  General = "general",
  LegalDisclaimer = "legal_disclaimer",
  Other = "other",
  Summary = "summary",
}

export enum BranchCategory {
  Architecture = "architecture",
  HostName = "host_name",
  Language = "language",
  Legacy = "legacy",
  PatchLevel = "patch_level",
  ProductFamily = "product_family",
  ProductName = "product_name",
  ProductVersion = "product_version",
  ProductVersionRange = "product_version_range",
  ServicePack = "service_pack",
  Specification = "specification",
  Vendor = "vendor",
}

export enum RemediationCategory {
  Mitigation = "mitigation",
  NoFixPlanned = "no_fix_planned",
  NoneAvailable = "none_available",
  VendorFix = "vendor_fix",
  Workaround = "workaround",
}

export enum Severity {
  None = "NONE",
  Low = "LOW",
  Medium = "MEDIUM",
  High = "HIGH",
  Critical = "CRITICAL",
}

const productIds = z.array(z.string());

const note = z.object({
  category: z.enum(NoteCategory),
  text: z.string(),
});

const product = z.object({
  product_id: z.string(),
  name: z.string(),
});

/** A node of the product tree, e.g. vendor > product name > version range. */
const branch = z.object({
  category: z.enum(BranchCategory),
  /** For a version range branch, the range: "vers:intdot/>=4.3|<6.4". */
  name: z.string(),
  product: product.optional(),
  get branches() {
    return z.array(branch).default([]);
  },
});

/** A combined product, e.g. "FortiOS installed on RUGGEDCOM APE1808". */
const relationship = z.object({ full_product_name: product });

const productTree = z.strictObject({
  branches: z.array(branch),
  relationships: z.array(relationship).default([]),
});

const score = z.object({
  cvss_v3: z.object({
    baseScore: z.number(),
    baseSeverity: z.enum(Severity),
  }),
  /** The product ids this score applies to. */
  products: productIds,
});

const remediation = z.object({
  category: z.enum(RemediationCategory),
  details: z.string(),
  product_ids: productIds,
});

const vulnerability = z.object({
  cve: z.string(),
  cwe: z.object({ id: z.string(), name: z.string() }),
  notes: z.array(note),
  product_status: z.strictObject({
    known_affected: productIds.default([]),
    known_not_affected: productIds.default([]),
  }),
  scores: z.array(score).default([]),
  remediations: z.array(remediation).default([]),
});

/** Who found or reported the vulnerabilities. */
const acknowledgment = z.object({
  names: z.array(z.string()).default([]),
  organization: z.string().optional(),
  summary: z.string().optional(),
});

const releaseDate = z.iso
  .datetime({ offset: true })
  .transform((text) => new Date(text));

const csaf = z.object({
  document: z.object({
    /** Another version is an error, not a guess. */
    csaf_version: z.literal("2.0"),
    title: z.string(),
    tracking: z.object({
      id: z.string(),
      initial_release_date: releaseDate,
      current_release_date: releaseDate,
    }),
    notes: z.array(note),
    acknowledgments: z.array(acknowledgment).default([]),
  }),
  product_tree: productTree,
  vulnerabilities: z.array(vulnerability),
});

export type Note = z.infer<typeof note>;
export type Acknowledgment = z.infer<typeof acknowledgment>;
export type Branch = z.infer<typeof branch>;
export type ProductTree = z.infer<typeof productTree>;
export type Score = z.infer<typeof score>;
export type Remediation = z.infer<typeof remediation>;
export type Vulnerability = z.infer<typeof vulnerability>;
export type Csaf = z.infer<typeof csaf>;

/** Validates one raw advisory; throws when it is not the CSAF we expect. */
export function parseCsaf(raw: Uint8Array): Csaf {
  const text = new TextDecoder().decode(raw);
  const json = JSON.parse(text);
  return csaf.parse(json);
}
