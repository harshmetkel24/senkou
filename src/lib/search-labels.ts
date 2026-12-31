import type { TFunction } from "i18next";
import { AniListError } from "@/lib/anilist-client";
import type { SearchFilters } from "@/lib/constants/search";

/** `t` must use the search namespace. */
export function filterLabel(
  t: TFunction,
  { format, season, year }: Omit<SearchFilters, "categories">,
) {
  return [
    format && t("formats." + format),
    season && t("seasons." + season),
    year,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function requestErrorLabel(t: TFunction, error: unknown) {
  const status = error instanceof AniListError ? error.status : undefined;
  if (status === 429) return t("limited");
  return t(status === 0 || status === 408 ? "offline" : "unavailable");
}
