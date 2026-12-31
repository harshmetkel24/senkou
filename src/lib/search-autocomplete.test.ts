import { expect, it, vi } from "vitest";
import { scopeFilters, type SearchFilters } from "./constants/search";
import { fetchSearchAutocomplete } from "./search-autocomplete";
import { fetchAniList } from "./anilist-client";

vi.mock("./anilist-client", () => ({
  fetchAniList: vi.fn(async () => ({ Page: { media: [], characters: [] } })),
}));

const sort = ["SEARCH_MATCH", "POPULARITY_DESC"];
const tv: SearchFilters = {
  categories: ["anime"],
  format: "TV",
  season: "FALL",
  year: 2026,
};

it("keeps compatible filters across scopes and strips irrelevant ones", () => {
  expect(scopeFilters(tv, ["manga", "anime"])).toEqual({
    ...tv,
    categories: ["anime", "manga"],
  });
  expect(scopeFilters(tv, ["characters"])).toEqual({
    categories: ["characters"],
  });
  expect(scopeFilters(tv, ["manga"])).toEqual({ categories: ["manga"] });
  expect(scopeFilters(tv, ["manga", "anime", "characters"])).toEqual({
    ...tv,
    categories: [],
  });
  expect(scopeFilters({ ...tv, format: "NOVEL" }, ["manga"])).toEqual({
    categories: ["manga"],
    format: "NOVEL",
  });
});

it("sends only the filters each suggestion source supports", async () => {
  const calls = vi.mocked(fetchAniList);
  calls.mockClear();
  await fetchSearchAutocomplete(" Black Clover ", {
    ...tv,
    categories: ["anime", "manga"],
  });
  expect(calls.mock.calls.map(([request]) => request.variables)).toEqual([
    {
      page: 1,
      perPage: 4,
      search: "Black Clover",
      sort,
      format: "TV",
      season: "FALL",
      seasonYear: 2026,
    },
    { page: 1, perPage: 4, search: "Black Clover", sort },
  ]);
  calls.mockClear();
  await fetchSearchAutocomplete("Berserk", {
    categories: ["manga"],
    format: "NOVEL",
  });
  expect(calls.mock.calls.map(([request]) => request.variables)).toEqual([
    { page: 1, perPage: 4, search: "Berserk", sort, format: "NOVEL" },
  ]);
  calls.mockClear();
  await fetchSearchAutocomplete(" ", tv);
  expect(calls).not.toHaveBeenCalled();
});
