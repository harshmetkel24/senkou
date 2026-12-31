import { afterEach, expect, it, vi } from "vitest";
import { fetchAniList } from "./anilist-client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("surfaces rate limits without repeating the request", async () => {
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", request);
  await expect(fetchAniList({ query: "query {}" })).rejects.toMatchObject({
    name: "AniListError",
    status: 429,
  });
  expect(request).toHaveBeenCalledTimes(1);
});

it("aborts a stalled response after ten seconds", async () => {
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  vi.stubGlobal("fetch", (_url: string, { signal }: RequestInit) =>
    new Promise((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason));
    }),
  );
  const pending = fetchAniList({ query: "query {}" });
  expect(timeout).toHaveBeenCalledWith(10_000);
  controller.abort(new DOMException("Request timed out", "TimeoutError"));
  await expect(pending).rejects.toMatchObject({ status: 408 });
});

it("distinguishes unreachable requests from a confirmed rate limit", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
  await expect(fetchAniList({ query: "query {}" })).rejects.toMatchObject({
    status: 0,
    message: expect.stringContaining("reach AniList"),
  });
});

it("explains a rejected search without showing the HTTP code", async () => {
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 400 }));
  vi.stubGlobal("fetch", request);
  await expect(fetchAniList({ query: "query {}" })).rejects.toMatchObject({
    status: 400,
    message: expect.stringContaining("search or filters"),
  });
  expect(request).toHaveBeenCalledTimes(1);
});
