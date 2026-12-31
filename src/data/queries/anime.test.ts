import { expect, it, vi } from "vitest";
import { fetchAniList } from "@/lib/anilist-client";
import { fetchAnimeSearch, fetchTrendingAnime } from "./anime";

vi.mock("@/lib/anilist-client", () => ({
  fetchAniList: vi.fn(async () => ({ Page: { media: [], pageInfo: {} } })),
}));

it("keeps the mood genre on later pages and clears it for All", async () => {
  await fetchTrendingAnime(2, 20, "Slice of Life");
  expect(fetchAniList).toHaveBeenLastCalledWith({
    query: expect.stringContaining("genre: $genre"),
    variables: { page: 2, perPage: 20, genre: "Slice of Life" },
  });
  await fetchTrendingAnime();
  expect(fetchAniList).toHaveBeenLastCalledWith({
    query: expect.stringContaining("isAdult: false"),
    variables: { page: 1, perPage: 20, genre: undefined },
  });
});

it("includes an episode exactly as long as the time limit", async () => {
  await fetchTrendingAnime(1, 20, "Mystery", 10);
  expect(fetchAniList).toHaveBeenLastCalledWith({
    query: expect.stringContaining("duration_lesser: $under"),
    variables: { page: 1, perPage: 20, genre: "Mystery", under: 11 },
  });
});

it("browses by popularity without a name and keeps paused and announced titles", async () => {
  await fetchAnimeSearch(undefined, 1, 24, { season: "FALL", seasonYear: 2027 });
  const [request] = vi.mocked(fetchAniList).mock.lastCall!;
  expect(request.variables).toEqual({
    page: 1,
    perPage: 24,
    sort: ["POPULARITY_DESC"],
    season: "FALL",
    seasonYear: 2027,
  });
  expect(request.query).toContain("status_not: CANCELLED");
  expect(request.query).not.toContain("status_in");
});
