import { expect, it } from "vitest";
import { queryParam, seasonParam, yearParam } from "./search-params";

it("drops broken link values instead of throwing", () => {
  expect(yearParam.parse("2026")).toBe(2026);
  for (const year of [undefined, null, "", "abc", 1200, 2026.5])
    expect(yearParam.parse(year)).toBeUndefined();
  expect(seasonParam.parse("FALL")).toBe("FALL");
  expect(seasonParam.parse("BAD")).toBeUndefined();
});

it("keeps numeric titles and shortens long names without splitting a character", () => {
  expect(queryParam.parse(86)).toBe("86");
  expect(queryParam.parse("  Naruto ")).toBe("Naruto");
  expect(queryParam.parse("   ")).toBeUndefined();
  expect(queryParam.parse({})).toBeUndefined();
  const long = queryParam.parse("a".repeat(59) + "😀😀")!;
  expect(Array.from(long)).toHaveLength(60);
  expect(() => encodeURIComponent(long)).not.toThrow();
});
