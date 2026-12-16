import { expect, test } from "vitest";
import { render } from "../../../src/sources/siemens/render";

const ADVISORY = {
  document: {
    csaf_version: "2.0",
    title: "SSA-000001: Example Advisory",
    tracking: {
      id: "SSA-000001",
      initial_release_date: "2026-01-01T00:00:00.000Z",
      current_release_date: "2026-01-02T00:00:00.000Z",
    },
    notes: [
      { category: "summary", text: "Overview text." },
      { category: "general", text: "Boilerplate, dropped." },
    ],
    acknowledgments: [
      {
        names: ["Ada Lovelace", "Alan Turing"],
        organization: "Example Labs",
        summary: "coordinated disclosure",
      },
      { organization: "Example Institute" },
      { names: ["Grace Hopper"], summary: "reporting the vulnerability" },
    ],
  },
  product_tree: {
    branches: [
      {
        category: "product_version_range",
        name: "vers:intdot/>=1.0|<2.0",
        product: { product_id: "1", name: "Product A" },
      },
      {
        category: "product_version_range",
        name: "vers:all/*",
        product: { product_id: "2", name: "Product B" },
      },
    ],
    relationships: [
      {
        full_product_name: { product_id: "3", name: "Product A on Product B" },
      },
    ],
  },
  vulnerabilities: [
    {
      cve: "CVE-0000-0001",
      cwe: { id: "CWE-1", name: "Example Weakness" },
      notes: [{ category: "description", text: "Described here." }],
      product_status: { known_affected: ["1", "2", "3"] },
      scores: [
        {
          cvss_v3: { baseScore: 9, baseSeverity: "CRITICAL" },
          products: ["1"],
        },
        {
          cvss_v3: { baseScore: 5.3, baseSeverity: "MEDIUM" },
          products: ["2"],
        },
      ],
      remediations: [
        {
          category: "mitigation",
          details: "Block port 1\non the firewall",
          product_ids: ["1", "2"],
        },
        {
          category: "vendor_fix",
          details: "Update to V2",
          product_ids: ["1"],
        },
        {
          category: "none_available",
          details: "No fix",
          product_ids: ["2"],
        },
      ],
    },
    {
      cve: "CVE-0000-0002",
      cwe: { id: "CWE-2", name: "Other Weakness" },
      notes: [
        { category: "summary", text: "First part." },
        { category: "summary", text: "Second part.\n# Not a heading" },
      ],
      product_status: { known_not_affected: ["2"] },
    },
  ],
};

const MARKDOWN = `## Overview

Overview text.

Published on 2026-01-01, last updated on 2026-01-02.

## CVE-0000-0001

CWE-1 Example Weakness

Described here.

- mitigation: Block port 1 on the firewall

## CVE-0000-0002

CWE-2 Other Weakness

First part.

Second part.
\\# Not a heading

## Products

- Product A >= 1.0 and < 2.0 | affected by CVE-0000-0001 (CVSS 9.0 CRITICAL) | vendor_fix: Update to V2
- Product A on Product B | affected by CVE-0000-0001
- Product B all versions | affected by CVE-0000-0001 (CVSS 5.3 MEDIUM), not affected by CVE-0000-0002 | none_available: No fix

## Acknowledgments

- Ada Lovelace, Alan Turing (Example Labs): coordinated disclosure
- Example Institute
- Grace Hopper: reporting the vulnerability
`;

test("renders an advisory as a document", () => {
  const json = JSON.stringify(ADVISORY);
  const raw = new TextEncoder().encode(json);

  expect(render(raw)).toEqual({
    id: "siemens:SSA-000001",
    title: "SSA-000001: Example Advisory",
    source: "https://cert-portal.siemens.com/productcert/html/ssa-000001.html",
    updated: new Date("2026-01-02T00:00:00Z"),
    raw,
    processedMarkdown: MARKDOWN,
  });
});
