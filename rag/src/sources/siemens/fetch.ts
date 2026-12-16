import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { ExpectedError } from "../../errors";
import { linkedId } from "../../models";
import { ID_PREFIX } from "./render";

const FEED_URL =
  "https://cert-portal.siemens.com/productcert/csaf/ssa-feed-tlp-white.json";
/** Siemens publishes no rate limit; stay gentle. */
const DELAY_MS = 500;
const USER_AGENT = "socrates-rag/0.1";
const TIMEOUT_MS = 30_000;
const TOO_MANY_REQUESTS = 429;

const feedEntry = z.object({
  id: z.string(),
  updated: z.iso.datetime({ offset: true }).transform((text) => new Date(text)),
  content: z.object({ src: z.url() }),
});

const feedFile = z.object({
  feed: z.object({ entry: z.array(feedEntry) }),
});

type FeedEntry = z.infer<typeof feedEntry>;

export class RateLimitedError extends ExpectedError {
  override name = "RateLimitedError";

  constructor() {
    super(
      "Siemens is rate limiting us (429) and does not say for how long. The " +
        "block lasted about 5 minutes when we measured it. Try again later.",
    );
  }
}

/**
 * Yields the raw CSAF of every advisory that is new or changed.
 *
 * `known` maps a document id to its stored `updated`.
 */
export async function* fetchAdvisories(
  known: ReadonlyMap<string, Date>,
): AsyncGenerator<Uint8Array> {
  const entries = await downloadFeed();
  for (const entry of entries) {
    if (isStored(entry, known)) {
      continue;
    }
    await sleep(DELAY_MS);
    const response = await download(entry.content.src);
    yield await response.bytes();
  }
}

async function downloadFeed(): Promise<FeedEntry[]> {
  const response = await download(FEED_URL);
  const json = await response.json();
  const { feed } = feedFile.parse(json);
  return feed.entry;
}

/** True when the stored copy is at least as new as the feed says. */
function isStored(entry: FeedEntry, known: ReadonlyMap<string, Date>): boolean {
  const documentId = linkedId(ID_PREFIX, entry.id);
  const stored = known.get(documentId);
  return stored !== undefined && stored >= entry.updated;
}

async function download(url: string): Promise<Response> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === TOO_MANY_REQUESTS) {
    throw new RateLimitedError();
  }
  if (!response.ok) {
    throw new Error(`Download failed with ${response.status}: ${url}`);
  }
  return response;
}
