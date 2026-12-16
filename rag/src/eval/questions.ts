import { z } from "zod";
import questionFile from "./questions.json";

export enum QuestionKind {
  /** Asks about a meaning, in other words than the document uses. */
  Semantic = "semantic",
  /**
   * Says what a device does ("protection relay") where the document only has its
   * product name ("SIPROTEC 5").
   */
  DeviceByFunction = "device_by_function",
  /** Names a CVE, an advisory or a well-known vulnerability. */
  Identifier = "identifier",
  /** Asks what to do about a product. */
  ProductFix = "product_fix",
  /** Needs every document that affects a product, not just one. */
  ProductCoverage = "product_coverage",
  /** No document answers it. */
  Unanswerable = "unanswerable",
}

const question = z.object({
  kind: z.enum(QuestionKind),
  question: z.string(),
  /** The ids of every document that answers it. */
  documents: z.array(z.string()),
});

export type Question = z.infer<typeof question>;

export const questions = z.array(question).parse(questionFile);
