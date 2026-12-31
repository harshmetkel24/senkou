import { expect, it, vi } from "vitest";
import { fetchAniList } from "@/lib/anilist-client";
import { fetchMangaSearch, fetchTrendingManga } from "./manga";

vi.mock("@/lib/anilist-client", () => ({ fetchAniList: vi.fn() }));

it("groups distinct roles by person in search and trending manga", async () => {
  const node = { id: 96868, name: { full: "Kentarou Miura" } };
  const media = {
    id: 100299, title: { english: "Berserk: The Flame Dragon Knight" },
    format: "NOVEL", staff: { edges: [
      { node, role: "Original Creator" }, { node, role: "Illustration" },
      { node, role: "Illustration" }, null,
      { node: { id: 99169, name: { full: "Makoto Fukami" } }, role: "Story" },
    ] },
  };
  vi.mocked(fetchAniList).mockResolvedValue({ Page: { media: [media], pageInfo: {} } });
  for (const result of [await fetchMangaSearch("Berserk"), await fetchTrendingManga()]) {
    expect(result.items[0].credits).toEqual([
      { id: 96868, name: "Kentarou Miura", roles: ["Original Creator", "Illustration"] },
      { id: 99169, name: "Makoto Fukami", roles: ["Story"] },
    ]);
  }
  for (const [request] of vi.mocked(fetchAniList).mock.calls) {
    expect(request.query).toMatch(/edges\s*\{\s*role/);
  }
});
