import { expect, it } from "vitest";
import {
  drawTitle,
  rouletteCandidates,
  minutesSchema,
  moodSchema,
  trendingAnimeInfiniteQueryOptions,
} from "./discovery";

it("exhausts each set of titles and avoids repeats at the boundary", () => {
  const candidates = [{ id: 1 }, { id: 2 }, { id: 3 }];
  let history: number[] = [];
  const picks: number[] = [];
  for (let count = 0; count < 6; count++) {
    const draw = drawTitle(candidates, history)!;
    history = draw.history;
    picks.push(draw.pick.id);
  }
  expect(new Set(picks.slice(0, 3)).size).toBe(3);
  expect(new Set(picks.slice(3)).size).toBe(3);
  expect(picks[2]).not.toBe(picks[3]);
});

it("handles empty, single-title and changed pools", () => {
  expect(drawTitle([], [])).toBeUndefined();
  expect(drawTitle([{ id: 4 }], [4])?.pick.id).toBe(4);
  expect(drawTitle([{ id: 3 }, { id: 4 }], [1, 3])?.pick.id).toBe(4);
});

it("rejects invalid filters and separates feeds by mood and time", () => {
  expect(moodSchema.safeParse("unknown").success).toBe(false);
  expect(minutesSchema.safeParse(-5).success).toBe(false);
  expect(minutesSchema.parse(25)).toBe(25);
  const key = trendingAnimeInfiniteQueryOptions("rush", 25).queryKey;
  expect(key).not.toEqual(
    trendingAnimeInfiniteQueryOptions("laugh", 25).queryKey,
  );
  expect(key).not.toEqual(trendingAnimeInfiniteQueryOptions("rush").queryKey);
});

it("keeps short episodes and removes music videos and labeled promos", () => {
  const episode = {
    id: 1,
    title: "Detective",
    format: "TV_SHORT",
    coverImage: "",
    genres: [],
    studios: [],
  };
  expect(
    rouletteCandidates([
      episode,
      { ...episode, id: 2, format: "MUSIC" },
      { ...episode, id: 3, format: "ONA", title: "Detective PV" },
      { ...episode, id: 4, title: "Detective Trailer 2" },
    ]),
  ).toEqual([episode]);
});

it("offers a regular series before bonus episodes and retains short extras as a fallback", () => {
  const series = { id: 1, format: "TV_SHORT", title: "Detective" };
  const bonus = { id: 2, format: "SPECIAL", title: "Detective Extra" };
  const dvd = { id: 3, format: "ONA", title: "Detective DVD Bonus" };
  const items = [bonus, dvd, series];
  expect(drawTitle(items, [])?.pick).toBe(series);
  expect(drawTitle(items, [1, 2])?.pick).toBe(dvd);
  expect(drawTitle([bonus], [])?.pick).toBe(bonus);
});
