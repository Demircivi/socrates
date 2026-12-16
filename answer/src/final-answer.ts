import { z } from "zod";

const claim = z.object({
  text: z.string().describe("One sentence of the answer, only what was asked."),
  document: z.string().describe("Id of the document you read it in."),
});

/** What the model gives when it calls no more tools. */
export const finalAnswer = z.object({
  found: z
    .boolean()
    .describe("True when the documents contain what the user asked for."),
  claims: z
    .array(claim)
    .describe(
      "The answer, sentence by sentence. Empty when the documents do not contain it.",
    ),
});

export type Claim = z.infer<typeof claim>;
