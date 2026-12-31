import { expect, it } from "vitest";
import { seasonOn } from "./season";

it("uses local calendar days and the same opt-out key on both sides of midnight", () => {
  expect(seasonOn(new Date(2026, 11, 29))).toBeUndefined();
  const event = seasonOn(new Date(2026, 11, 30));
  expect(event?.year).toBe(2027);
  expect(event).toEqual(seasonOn(new Date(2027, 0, 3, 23, 59)));
  expect(seasonOn(new Date(2027, 0, 4))).toBeUndefined();
  expect(seasonOn(new Date(2027, 11, 31))?.key).not.toBe(event?.key);
});

it("limits the Christmas theme to its scheduled dates", () => {
  expect(seasonOn(new Date(2026, 11, 24))?.theme).toBe("christmas");
  expect(seasonOn(new Date(2026, 11, 26))?.theme).toBe("christmas");
  expect(seasonOn(new Date(2026, 11, 27))).toBeUndefined();
});
