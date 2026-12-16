import { asc, sql } from "drizzle-orm";
import { ExpectedError } from "../errors";
import { db } from "../storage/db";
import { documents } from "../storage/schema";

/** Between the parts of an identifier people write a hyphen, a space or nothing. */
const CVE = /^CVE[\s\p{Dash}_:]*(\d{4})[\s\p{Dash}_]*(\d{4,})$/iu;
const SIEMENS_ADVISORY = /^SSA[\s\p{Dash}_:]*(\d{6})$/iu;

/**
 * The ids of every document that mentions a CVE or an advisory ("CVE-2022-0778",
 * "cve 2022 0778", "ssa852501"), in its title or anywhere in its markdown.
 *
 * Unlike a search this is complete: an empty list means no stored document mentions
 * it. That says nothing about which products are affected. A document in the list may
 * only refer to the CVE, without having a section about it.
 */
export async function findDocumentsMentioning(
  identifier: string,
): Promise<string[]> {
  const normalized = tryNormalize(identifier);
  if (!normalized) {
    // Not an empty list: that would claim we looked and found nothing.
    throw new ExpectedError(`Not a CVE or advisory id: "${identifier}"`);
  }
  const wholeIdentifier = `\\m${normalized}\\M`;
  const rows = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      sql`${documents.title} ~* ${wholeIdentifier} or ${documents.processedMarkdown} ~* ${wholeIdentifier}`,
    )
    .orderBy(asc(documents.id));
  return rows.map(({ id }) => id);
}

/** One spelling for each identifier: "cve 2022 0778" is "CVE-2022-0778". */
function tryNormalize(identifier: string): string | undefined {
  const text = identifier.trim();
  const [, year, number] = CVE.exec(text) ?? [];
  if (year && number) {
    return `CVE-${year}-${number}`;
  }
  const [, advisory] = SIEMENS_ADVISORY.exec(text) ?? [];
  return advisory ? `SSA-${advisory}` : undefined;
}
