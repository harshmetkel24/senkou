import {
  scopeFilters,
  SEARCH_ANIME_FORMAT_VALUES,
  type SearchCategory,
  type SearchFilters,
  type SearchMediaFormat,
  type SearchSeason,
} from "@/lib/constants/search";

const seasons: Record<string, SearchSeason> = {
  winter: "WINTER",
  冬: "WINTER",
  spring: "SPRING",
  春: "SPRING",
  summer: "SUMMER",
  夏: "SUMMER",
  fall: "FALL",
  autumn: "FALL",
  秋: "FALL",
};

const formats: Record<string, SearchMediaFormat> = {
  tv: "TV",
  テレビ: "TV",
  movie: "MOVIE",
  movies: "MOVIE",
  film: "MOVIE",
  films: "MOVIE",
  映画: "MOVIE",
  ova: "OVA",
  ona: "ONA",
  novel: "NOVEL",
  novels: "NOVEL",
  小説: "NOVEL",
  manhwa: "MANHWA",
  韓国漫画: "MANHWA",
  manhua: "MANHUA",
  中国漫画: "MANHUA",
};

const libraries: Record<string, SearchCategory> = {
  anime: "anime",
  アニメ: "anime",
  manga: "manga",
  マンガ: "manga",
  漫画: "manga",
};

const yearWord = /^(\d{4})年?$/;

export type SearchWords = {
  filters: SearchFilters;
  /** What is left to match by name. */
  rest: string;
  /** Every word is a filter, and there are enough of them to be sure. */
  certain: boolean;
};

/**
 * Reads "fall 2026" or "naruto 2002" as filters. Titles contain these words too
 * ("Summer Wars"), so callers offer the reading and never apply it unasked.
 */
export function readSearchWords(
  text: string,
  maxYear: number,
): SearchWords | undefined {
  let library: SearchCategory | undefined;
  let format: SearchMediaFormat | undefined;
  let season: SearchSeason | undefined;
  let year: number | undefined;
  let count = 0;
  const rest: string[] = [];
  const words = text
    .normalize("NFKC")
    .trim()
    // Japanese is written without spaces: 2026年秋アニメ
    .replace(/(\d{4}年)(?=\S)/g, "$1 ")
    .replace(/([春夏秋冬])(?=アニメ|映画|の)の?/g, "$1 ")
    .split(/\s+/);

  for (const word of words) {
    const key = word.toLowerCase();
    const digits = Number(yearWord.exec(word)?.[1]);
    if (!year && digits >= 1940 && digits <= maxYear) year = digits;
    else if (!season && Object.hasOwn(seasons, key)) season = seasons[key];
    else if (!format && Object.hasOwn(formats, key)) format = formats[key];
    else if (!library && Object.hasOwn(libraries, key)) library = libraries[key];
    else {
      rest.push(word);
      continue;
    }
    count++;
  }

  if (rest.length ? !year : !count) return;
  const animeOnly =
    season || year || SEARCH_ANIME_FORMAT_VALUES.some((f) => f === format);
  const wanted = library ?? (animeOnly ? "anime" : "manga");
  const filters = scopeFilters({ categories: [], format, season, year }, [
    wanted,
  ]);
  // "manga 2026" asks for something AniList search filters can't express here.
  if (
    filters.format !== format ||
    filters.season !== season ||
    filters.year !== year
  )
    return;
  return { filters, rest: rest.join(" "), certain: !rest.length && count > 1 };
}
