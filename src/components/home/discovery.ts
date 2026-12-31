import { infiniteQueryOptions } from "@tanstack/react-query";
import {
  Coffee,
  Heart,
  Lightning,
  MaskHappy,
  Detective,
  TrendUp,
} from "@phosphor-icons/react";
import { z } from "zod";
import { fetchTrendingAnime, type AnimeListItem } from "@/data/queries/anime";

export const minutesSchema = z.union([
  z.literal(10),
  z.literal(25),
  z.literal(120),
]);

export const timeLimits = minutesSchema.options.map((option) => option.value);
export const moodSchema = z.enum([
  "all",
  "unwind",
  "laugh",
  "rush",
  "romance",
  "mystery",
]);
export type Mood = z.infer<typeof moodSchema>;
export const moods = {
  all: [TrendUp, undefined],
  unwind: [Coffee, "Slice of Life"],
  laugh: [MaskHappy, "Comedy"],
  rush: [Lightning, "Action"],
  romance: [Heart, "Romance"],
  mystery: [Detective, "Mystery"],
} as const;

export const trendingAnimeInfiniteQueryOptions = (
  mood: Mood = "all",
  minutes?: number,
) =>
  infiniteQueryOptions({
    queryKey:
      mood === "all" && !minutes
        ? ["anime", "trending", "infinite"]
        : ["anime", "trending", "infinite", mood, minutes],
    queryFn: ({ pageParam }) =>
      fetchTrendingAnime(pageParam, 20, moods[mood][1], minutes),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 5,
  });

export function rouletteCandidates(items: AnimeListItem[]) {
  return items.filter(
    (item) =>
      item.format !== "MUSIC" &&
      !/\b(PV|promo|trailer)\s*\d*$/i.test(item.title),
  );
}

export function isExtra(item: { format?: string; title?: string }) {
  return item.format === "SPECIAL" || item.format === "OVA" ||
    /\b(?:specials?|bonus|recap|ova|oad|dvd)\b(?:\s*(?:\d+|episode))?$/i.test(item.title ?? "");
}

export function drawTitle<T extends { id: number; format?: string; title?: string }>(
  items: T[],
  history: number[],
) {
  if (!items.length) return;
  const unseen = items.filter((item) => !history.includes(item.id));
  const fresh = unseen.length
    ? unseen
    : items.filter((item) => item.id !== history.at(-1));
  const pool = fresh.length ? fresh : items;
  const mainTitles = pool.filter(item => !isExtra(item));
  const choices = mainTitles.length ? mainTitles : pool;
  const pick = choices[Math.floor(Math.random() * choices.length)];
  return { pick, history: unseen.length ? [...history, pick.id] : [pick.id] };
}
