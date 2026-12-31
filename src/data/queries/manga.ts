import { fetchAniList } from "@/lib/anilist-client";
import type { SearchMediaFormat } from "@/lib/constants/search";

import { sanitizeDescription, sanitizeSearchTerm } from "./utils";

const TRENDING_MANGA_QUERY = /* GraphQL */ `
  query TrendingManga($page: Int!, $perPage: Int!) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        total
        perPage
        currentPage
        lastPage
        hasNextPage
      }
      media(
        type: MANGA
        sort: [TRENDING_DESC, SCORE_DESC]
        status_in: [RELEASING, FINISHED]
        isAdult: false
      ) {
        id
        format
        status
        chapters
        volumes
        averageScore
        popularity
        genres
        description
        bannerImage
        coverImage {
          extraLarge
          large
          color
        }
        staff(perPage: 6) {
          edges {
            role
            node {
              id
              name {
                full
                native
              }
            }
          }
        }
        title {
          romaji
          english
          native
        }
      }
    }
  }
`;

type MangaPageQueryResult = {
  Page: {
    pageInfo: {
      total: number;
      perPage: number;
      currentPage: number;
      lastPage: number;
      hasNextPage: boolean;
    };
    media: MangaMedia[];
  };
};

type MangaMedia = {
  id: number;
  format: string | null;
  status: string | null;
  chapters: number | null;
  volumes: number | null;
  averageScore: number | null;
  popularity: number | null;
  genres: string[] | null;
  description: string | null;
  bannerImage: string | null;
  coverImage: {
    extraLarge: string | null;
    large: string | null;
    color: string | null;
  } | null;
  staff: {
    edges: Array<{
      role: string | null;
      node: {
        id: number;
        name: { full: string | null; native: string | null } | null;
      } | null;
    } | null>;
  } | null;
  title: {
    romaji: string | null;
    english: string | null;
    native: string | null;
  };
};

export type MangaListItem = {
  id: number;
  title: string;
  coverImage: string;
  bannerImage?: string;
  color?: string;
  format?: string;
  status?: string;
  chapters?: number;
  volumes?: number;
  episodes?: number;
  episodeLabel?: string;
  episodeUnit?: string;
  averageScore?: number;
  popularity?: number;
  genres: string[];
  credits: Array<{ id: number; name: string; roles: string[] }>;
  description?: string;
};

export type MangaListPage = {
  items: MangaListItem[];
  pageInfo: MangaPageQueryResult["Page"]["pageInfo"];
};

const normalizeStaff = (media: MangaMedia): MangaListItem["credits"] => {
  const credits = new Map<number, MangaListItem["credits"][number]>();
  for (const edge of media.staff?.edges ?? []) {
    const person = edge?.node;
    const name = person?.name?.full || person?.name?.native;
    if (!person || !name) continue;
    const credit = credits.get(person.id) ?? { id: person.id, name, roles: [] as string[] };
    const role = edge?.role?.trim();
    if (role && !credit.roles.includes(role)) credit.roles.push(role);
    credits.set(person.id, credit);
  }
  return Array.from(credits.values());
};

const normalizeManga = (media: MangaMedia): MangaListItem => {
  const hasChapters = Boolean(media.chapters);
  const hasVolumes = Boolean(media.volumes);

  return {
    id: media.id,
    title:
      media.title.english ??
      media.title.romaji ??
      media.title.native ??
      "Untitled",
    coverImage:
      media.coverImage?.extraLarge ??
      media.coverImage?.large ??
      media.bannerImage ??
      "/senkou-circle-logo.png",
    bannerImage: media.bannerImage ?? undefined,
    color: media.coverImage?.color ?? undefined,
    format: media.format ?? undefined,
    status: media.status ?? undefined,
    chapters: media.chapters ?? undefined,
    volumes: media.volumes ?? undefined,
    episodes: media.chapters ?? media.volumes ?? undefined,
    episodeLabel: hasChapters ? "Chapters" : hasVolumes ? "Volumes" : undefined,
    episodeUnit: hasChapters ? "ch" : hasVolumes ? "vol" : undefined,
    averageScore: media.averageScore ?? undefined,
    popularity: media.popularity ?? undefined,
    genres: media.genres?.filter(Boolean) ?? [],
    credits: normalizeStaff(media),
    description: sanitizeDescription(media.description),
  };
};

export const fetchTrendingManga = async (
  page = 1,
  perPage = 20,
): Promise<MangaListPage> => {
  const data = await fetchAniList<MangaPageQueryResult>({
    query: TRENDING_MANGA_QUERY,
    variables: { page, perPage },
  });

  return {
    items: data.Page.media.map(normalizeManga),
    pageInfo: data.Page.pageInfo,
  };
};

const SEARCH_MANGA_QUERY = /* GraphQL */ `
  query SearchManga(
    $page: Int!
    $perPage: Int!
    $search: String
    $sort: [MediaSort]
    $format: MediaFormat
    $country: CountryCode
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        total
        perPage
        currentPage
        lastPage
        hasNextPage
      }
      media(
        type: MANGA
        search: $search
        format: $format
        countryOfOrigin: $country
        sort: $sort
        status_not: CANCELLED
        isAdult: false
      ) {
        id
        format
        status
        chapters
        volumes
        averageScore
        popularity
        genres
        description
        bannerImage
        coverImage {
          extraLarge
          large
          color
        }
        staff(perPage: 6) {
          edges {
            role
            node {
              id
              name {
                full
                native
              }
            }
          }
        }
        title {
          romaji
          english
          native
        }
      }
    }
  }
`;

type MangaSearchFilters = {
  format?: SearchMediaFormat;
};

export const fetchMangaSearch = async (
  searchTerm: string | undefined,
  page = 1,
  perPage = 20,
  filters: MangaSearchFilters = {},
): Promise<MangaListPage> => {
  const sanitizedSearch = sanitizeSearchTerm(searchTerm);

  const country = filters.format === "MANHWA" ? "KR" : filters.format === "MANHUA" ? "CN" : undefined;
  const data = await fetchAniList<MangaPageQueryResult>({
    query: SEARCH_MANGA_QUERY,
    variables: {
      page,
      perPage,
      search: sanitizedSearch,
      sort: sanitizedSearch
        ? ["SEARCH_MATCH", "POPULARITY_DESC"]
        : ["POPULARITY_DESC"],
      format: country ? "MANGA" : filters.format,
      country,
    },
  });

  return {
    items: data.Page.media.map(normalizeManga),
    pageInfo: data.Page.pageInfo,
  };
};
