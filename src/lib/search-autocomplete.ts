import { fetchAnimeSearch, type AnimeListItem } from "@/data/queries/anime";
import {
  fetchCharacterSearch,
  type CharacterListItem,
} from "@/data/queries/characters";
import { fetchMangaSearch, type MangaListItem } from "@/data/queries/manga";
import {
  getSearchCategoryLabel,
  SEARCH_CATEGORY_VALUES,
  SEARCH_ANIME_FORMAT_VALUES,
  SEARCH_MANGA_FORMAT_VALUES,
  type SearchFilters,
  type SearchCategory,
} from "@/lib/constants/search";

export type SearchAutocompleteItem = {
  id: number;
  title: string;
  image?: string;
} & (
  | { category: "anime"; data: AnimeListItem }
  | { category: "manga"; data: MangaListItem }
  | { category: "characters"; data: CharacterListItem }
);

export type SearchAutocompleteGroup = {
  category: SearchCategory;
  label: string;
  items: SearchAutocompleteItem[];
};

export type SearchAutocompleteResult = {
  query: string;
  groups: SearchAutocompleteGroup[];
};

const AUTOCOMPLETE_PER_CATEGORY = 4;

const mapAnimeItem = (item: AnimeListItem): SearchAutocompleteItem => ({
  id: item.id,
  data: item,
  title: item.title,
  image: item.coverImage,
  category: "anime",
});

const mapMangaItem = (item: MangaListItem): SearchAutocompleteItem => ({
  id: item.id,
  data: item,
  title: item.title,
  image: item.coverImage,
  category: "manga",
});

const mapCharacterItem = (item: CharacterListItem): SearchAutocompleteItem => ({
  id: item.id,
  data: item,
  title: item.name,
  image: item.image,
  category: "characters",
});

const createAnimeGroup = (
  items: AnimeListItem[],
  limit: number,
): SearchAutocompleteGroup => ({
  category: "anime",
  label: getSearchCategoryLabel("anime"),
  items: items.slice(0, limit).map(mapAnimeItem),
});

const createMangaGroup = (
  items: MangaListItem[],
  limit: number,
): SearchAutocompleteGroup => ({
  category: "manga",
  label: getSearchCategoryLabel("manga"),
  items: items.slice(0, limit).map(mapMangaItem),
});

const createCharacterGroup = (
  items: CharacterListItem[],
  limit: number,
): SearchAutocompleteGroup => ({
  category: "characters",
  label: getSearchCategoryLabel("characters"),
  items: items.slice(0, limit).map(mapCharacterItem),
});

export async function fetchSearchAutocomplete(
  query: string,
  { categories, format, season, year }: SearchFilters,
): Promise<SearchAutocompleteResult> {
  query = query.trim();
  if (!query) return { query, groups: [] };
  const scopes = categories.length ? categories : SEARCH_CATEGORY_VALUES;
  const limit = AUTOCOMPLETE_PER_CATEGORY;
  const groups = await Promise.all(
    scopes.map(async (category) => {
      if (category === "anime") {
        const result = await fetchAnimeSearch(query, 1, limit, {
          format: SEARCH_ANIME_FORMAT_VALUES.find((f) => f === format),
          season,
          seasonYear: year,
        });
        return createAnimeGroup(result.items, limit);
      }
      if (category === "manga") {
        const result = await fetchMangaSearch(query, 1, limit, {
          format: SEARCH_MANGA_FORMAT_VALUES.find((f) => f === format),
        });
        return createMangaGroup(result.items, limit);
      }
      const result = await fetchCharacterSearch(query, 1, limit);
      return createCharacterGroup(result.items, limit);
    }),
  );
  return { query, groups: groups.filter((group) => group.items.length) };
}
