import { afterEach, expect, test, vi } from "vitest";
import {
  fetchAdvisories,
  RateLimitedError,
} from "../../../src/sources/siemens/fetch";

function entry(id: string) {
  return {
    id,
    updated: "2026-01-02T00:00:00Z",
    content: { src: `https://example.com/${id}` },
  };
}

vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

afterEach(() => {
  vi.unstubAllGlobals();
});

test("downloads only new and changed advisories", async () => {
  const feed = { feed: { entry: ["NEW", "CHANGED", "SAME"].map(entry) } };
  vi.stubGlobal("fetch", async (url: string) =>
    url.startsWith("https://example.com/")
      ? new Response(url)
      : Response.json(feed),
  );
  const known = new Map([
    ["siemens:CHANGED", new Date("2026-01-01T00:00:00Z")],
    ["siemens:SAME", new Date("2026-01-02T00:00:00Z")],
  ]);

  const result = Array.fromAsync(fetchAdvisories(known), (raw) =>
    new TextDecoder().decode(raw),
  );

  expect(await result).toEqual([
    "https://example.com/NEW",
    "https://example.com/CHANGED",
  ]);
});

test.each([
  [429, RateLimitedError],
  [500, "Download failed with 500"],
])("stops on a %i response", async (status, error) => {
  vi.stubGlobal("fetch", async () => new Response(null, { status }));

  const first = fetchAdvisories(new Map()).next();

  await expect(first).rejects.toThrow(error);
});
