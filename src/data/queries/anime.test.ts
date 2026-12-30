import { expect, it, vi } from "vitest";
import { fetchAniList } from "@/lib/anilist-client";
import { fetchTrendingAnime } from "./anime";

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
