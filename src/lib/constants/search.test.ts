import { expect, it } from "vitest";
import { searchTarget, type SearchFilters } from "./search";

const target = (
  filters: Partial<SearchFilters>,
  path = "/",
  q?: string,
) => searchTarget(q, { categories: [], ...filters }, path);

it("browses the one library the filters can narrow", () => {
  expect(target({ season: "FALL", year: 2026 })).toEqual({
    to: "/anime",
    search: { season: "FALL", year: 2026 },
  });
  expect(target({ format: "NOVEL", year: 2026 })).toEqual({
    to: "/manga",
    search: { format: "NOVEL" },
  });
  expect(target({ categories: ["characters"] }).to).toBe("/characters");
  expect(target({ categories: ["anime", "manga"] })).toEqual({
    to: "/search",
    search: { categories: ["anime", "manga"] },
  });
});

it("returns to the unfiltered library after clearing filters", () => {
  expect(target({}, "/anime")).toEqual({ to: "/anime", search: {} });
  expect(target({}, "/search").to).toBe("/search");
});

it("keeps named searches in the current library or on /search", () => {
  const filters: Partial<SearchFilters> = { categories: ["anime"], year: 2002 };
  expect(target(filters, "/anime", "Naruto")).toEqual({
    to: "/anime",
    search: { q: "Naruto", year: 2002 },
  });
  expect(target(filters, "/", "Naruto")).toEqual({
    to: "/search",
    search: { q: "Naruto", categories: ["anime"], year: 2002 },
  });
});
