import { z } from "zod";

/** What both endpoints take. */
export const questionBody = z.object({ question: z.string().trim().min(1) });
