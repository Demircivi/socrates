/** A failure we anticipate: its message is enough, no stack trace needed. */
export class ExpectedError extends Error {
  override name = "ExpectedError";
}
