export const SEARCH_CATEGORY_VALUES = ["anime", "manga", "characters"] as const;

export type SearchCategory = (typeof SEARCH_CATEGORY_VALUES)[number];

export const SEARCH_CATEGORIES: ReadonlyArray<{
  label: string;
  value: SearchCategory;
}> = [
  { label: "Anime", value: "anime" },
  { label: "Manga", value: "manga" },
  { label: "Characters", value: "characters" },
] as const;

export const SEARCH_ANIME_FORMAT_VALUES = [
  "TV",
  "TV_SHORT",
  "MOVIE",
  "SPECIAL",
  "OVA",
  "ONA",
  "MUSIC",
] as const;

export const SEARCH_MANGA_FORMAT_VALUES = [
  "MANGA",
  "NOVEL",
  "ONE_SHOT",
  "MANHWA",
  "MANHUA",
] as const;

export const SEARCH_MEDIA_FORMAT_VALUES = [
  ...SEARCH_ANIME_FORMAT_VALUES,
  ...SEARCH_MANGA_FORMAT_VALUES,
] as const;

export type SearchMediaFormat = (typeof SEARCH_MEDIA_FORMAT_VALUES)[number];

export const SEARCH_SEASON_VALUES = [
  "WINTER",
  "SPRING",
  "SUMMER",
  "FALL",
] as const;

export type SearchSeason = (typeof SEARCH_SEASON_VALUES)[number];

const CATEGORY_ORDER = new Map(
  SEARCH_CATEGORY_VALUES.map((value, index) => [value, index] as const),
);

export function isSearchCategory(value: unknown): value is SearchCategory {
  return (
    typeof value === "string" &&
    (SEARCH_CATEGORY_VALUES as readonly string[]).some(
      (category) => category === value,
    )
  );
}

export function getSearchCategoryLabel(category: SearchCategory) {
  return (
    SEARCH_CATEGORIES.find((entry) => entry.value === category)?.label ??
    category
  );
}

export function sortSearchCategories(
  categories: Iterable<SearchCategory>,
): SearchCategory[] {
  const seen = new Set<SearchCategory>();
  const uniqueByOrder: SearchCategory[] = [];

  for (const category of categories) {
    if (seen.has(category)) continue;
    seen.add(category);
    uniqueByOrder.push(category);
  }

  return uniqueByOrder.sort(
    (a, b) =>
      (CATEGORY_ORDER.get(a) ?? Number.POSITIVE_INFINITY) -
      (CATEGORY_ORDER.get(b) ?? Number.POSITIVE_INFINITY),
  );
}

export function decodeSearchCategoriesParam(value: unknown): SearchCategory[] {
  const raw = Array.isArray(value) ? value : value ? [value] : [];
  const filtered = raw.filter((entry): entry is SearchCategory =>
    isSearchCategory(entry),
  );

  return sortSearchCategories(filtered);
}

export type SearchFilters = {
  categories: SearchCategory[];
  format?: SearchMediaFormat;
  season?: SearchSeason;
  year?: number;
};

export function scopeFilters(
  filters: SearchFilters,
  selection: SearchCategory[],
): SearchFilters {
  const unique = sortSearchCategories(selection);
  const categories =
    unique.length === SEARCH_CATEGORY_VALUES.length ? [] : unique;
  const anime = !categories.length || categories.includes("anime");
  const manga = !categories.length || categories.includes("manga");
  return {
    categories,
    format:
      (anime && SEARCH_ANIME_FORMAT_VALUES.some((f) => f === filters.format)) ||
      (manga && SEARCH_MANGA_FORMAT_VALUES.some((f) => f === filters.format))
        ? filters.format
        : undefined,
    season: anime ? filters.season : undefined,
    year: anime ? filters.year : undefined,
  };
}

/** Without a name to match, only these libraries can be narrowed by the filters. */
export function browseScopes({
  categories,
  format,
  season,
  year,
}: SearchFilters): SearchCategory[] {
  if (!format && !season && !year) return categories;
  const isManga = SEARCH_MANGA_FORMAT_VALUES.some((f) => f === format);
  const match = isManga ? "manga" : "anime";
  return !categories.length || categories.includes(match) ? [match] : [];
}

/** One library opens its own page. Several share /search. */
export function searchTarget(
  q: string | undefined,
  filters: SearchFilters,
  path: string,
) {
  const library = isSearchCategory(path.slice(1)) ? path : undefined;
  const scopes = q ? filters.categories : browseScopes(filters);
  const only = scopes.length === 1 ? "/" + scopes[0] : undefined;
  const { categories, ...media } = scopeFilters(filters, scopes);
  if (only && (!q || only === library)) return { to: only, search: { q, ...media } };
  if (!q && !scopes.length && library) return { to: library, search: {} };
  return { to: "/search", search: { q, categories, ...media } };
}
