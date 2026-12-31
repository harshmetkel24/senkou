import {
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, RefreshCw, Search as SearchIcon } from "@/lib/icons";
import { useState, type ReactNode } from "react";
import { z } from "zod";

import type { CharacterCardData } from "@/components/characters/character-card";
import { CharacterDetailPanel } from "@/components/characters/character-detail-panel";
import {
  CharacterGrid,
  CharacterGridSkeleton,
} from "@/components/characters/character-grid";
import { RouteErrorBoundary } from "@/components/helpers/RouteErrorBoundary";
import {
  MediaDetailPanel,
  type MediaDetailData,
} from "@/components/media/media-detail-panel";
import { MediaGrid, MediaGridSkeleton } from "@/components/media/media-grid";
import { Button } from "@/components/ui/button";
import { fetchAnimeSearch } from "@/data/queries/anime";
import {
  fetchCharacterSearch,
  fetchTrendingCharacters,
} from "@/data/queries/characters";
import { fetchMangaSearch } from "@/data/queries/manga";
import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import {
  browseScopes,
  decodeSearchCategoriesParam,
  scopeFilters,
  SEARCH_ANIME_FORMAT_VALUES,
  SEARCH_CATEGORY_VALUES,
  SEARCH_MANGA_FORMAT_VALUES,
  SEARCH_MEDIA_FORMAT_VALUES,
  type SearchCategory,
  type SearchFilters,
} from "@/lib/constants/search";
import { usePageTranslation } from "@/lib/i18n";
import { filterLabel, requestErrorLabel } from "@/lib/search-labels";
import { queryParam, seasonParam, yearParam } from "@/lib/search-params";

const OVERVIEW_PAGE_SIZE = 6;

const searchSchema = z.object({
  q: queryParam,
  categories: z.unknown().transform(decodeSearchCategoriesParam),
  format: z.enum(SEARCH_MEDIA_FORMAT_VALUES).optional().catch(undefined),
  season: seasonParam,
  year: yearParam,
});

const fetchers = {
  anime: (query: string | undefined, { format, season, year }: SearchFilters) =>
    fetchAnimeSearch(query, 1, OVERVIEW_PAGE_SIZE, {
      format: SEARCH_ANIME_FORMAT_VALUES.find((f) => f === format),
      season,
      seasonYear: year,
    }),
  manga: (query: string | undefined, { format }: SearchFilters) =>
    fetchMangaSearch(query, 1, OVERVIEW_PAGE_SIZE, {
      format: SEARCH_MANGA_FORMAT_VALUES.find((f) => f === format),
    }),
  characters: (query: string | undefined, _: SearchFilters) =>
    query
      ? fetchCharacterSearch(query, 1, OVERVIEW_PAGE_SIZE)
      : fetchTrendingCharacters(1, OVERVIEW_PAGE_SIZE),
};

const overviewQueryOptions = <C extends SearchCategory>(
  category: C,
  query: string | undefined,
  filters: SearchFilters,
) => {
  const { categories: _, ...own } = scopeFilters(filters, [category]);
  return {
    queryKey: ["search", "overview", category, query, own],
    queryFn: () =>
      fetchers[category](query, filters) as ReturnType<(typeof fetchers)[C]>,
    staleTime: 1000 * 60 * 2,
  };
};

/** Libraries with something to show. A name searches them all by default. */
const visibleScopes = (query: string | undefined, filters: SearchFilters) =>
  !query
    ? browseScopes(filters)
    : filters.categories.length
      ? filters.categories
      : [...SEARCH_CATEGORY_VALUES];

function withLegacyCategorySupport(
  search: Record<string, unknown> | null | undefined
) {
  if (!search) return undefined;
  if ("categories" in search || !("category" in search)) return search;

  const { category, ...rest } = search as {
    category?: unknown;
  } & Record<string, unknown>;

  return {
    ...rest,
    categories: category,
  };
}

export const Route = createFileRoute("/search")({
  validateSearch: (search) =>
    searchSchema.parse(withLegacyCategorySupport(search) ?? {}),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps: resolvedSearch, preload }) => {
    // A slow category should not block the other search sections.
    if (!preload && !import.meta.env.SSR) return;
    const { q, categories, ...media } = resolvedSearch;
    const filters = scopeFilters({ categories, ...media }, categories);
    await Promise.all(
      visibleScopes(q, filters).map((category) =>
        context.queryClient.prefetchQuery<unknown>(
          overviewQueryOptions(category, q, filters),
        ),
      ),
    );
  },
  component: SearchRoute,
  errorComponent: (props) => (
    <RouteErrorBoundary
      {...props}
      title="Search systems failed to boot"
      description="AniList didn't respond in time. Jump to a sidebar route or retry shortly."
    />
  ),
});

function SearchRoute() {
  const { q, categories, format, season, year } = Route.useSearch();
  const navigate = useNavigate();
  const [activeMedia, setActiveMedia] = useState<
    | { kind: "ANIME"; media: MediaDetailData }
    | { kind: "MANGA"; media: MediaDetailData }
    | null
  >(null);
  const [isMediaPanelOpen, setIsMediaPanelOpen] = useState(false);
  const [activeCharacter, setActiveCharacter] =
    useState<CharacterCardData | null>(null);
  const [isCharacterPanelOpen, setIsCharacterPanelOpen] = useState(false);
  const animeWatchlist = useWatchlistAdd({
    kind: "ANIME",
    activeMediaId:
      activeMedia?.kind === "ANIME" ? activeMedia.media.id : undefined,
  });
  const mangaWatchlist = useWatchlistAdd({
    kind: "MANGA",
    activeMediaId:
      activeMedia?.kind === "MANGA" ? activeMedia.media.id : undefined,
  });
  const { t, language } = usePageTranslation("search");
  const filters = scopeFilters({ categories, format, season, year }, categories);
  const scopes = visibleScopes(q, filters);
  const label = filterLabel(t, filters);
  const scopeLabel = new Intl.ListFormat(language).format(
    filters.categories.map((category) => t("scopes." + category)),
  );
  const title = q
    ? scopeLabel
      ? t("results.scoped", { scope: scopeLabel, query: q })
      : t("results.matches", { query: q })
    : scopes.length
      ? label || scopeLabel
      : t("results.title");
  const animeQuery = useQuery({
    ...overviewQueryOptions("anime", q, filters),
    enabled: scopes.includes("anime"),
  });
  const mangaQuery = useQuery({
    ...overviewQueryOptions("manga", q, filters),
    enabled: scopes.includes("manga"),
  });
  const charactersQuery = useQuery({
    ...overviewQueryOptions("characters", q, filters),
    enabled: scopes.includes("characters"),
  });

  const handleClear = () =>
    navigate({
      to: "/search",
      search: q ? { categories, format, season, year } : { categories: [] },
    });

  const handleSelectAnime = (media: MediaDetailData) => {
    setActiveMedia({ kind: "ANIME", media });
    setIsMediaPanelOpen(true);
  };

  const handleSelectManga = (media: MediaDetailData) => {
    setActiveMedia({ kind: "MANGA", media });
    setIsMediaPanelOpen(true);
  };

  const handleSelectCharacter = (character: CharacterCardData) => {
    setActiveCharacter(character);
    setIsCharacterPanelOpen(true);
  };

  const closeMediaPanel = () => setIsMediaPanelOpen(false);
  const closeCharacterPanel = () => setIsCharacterPanelOpen(false);

  const activeWatchlist =
    activeMedia?.kind === "ANIME"
      ? animeWatchlist
      : activeMedia?.kind === "MANGA"
      ? mangaWatchlist
      : undefined;

  const viewAnime = () =>
    navigate({
      to: "/anime",
      search: { q, format: SEARCH_ANIME_FORMAT_VALUES.find(f => f === format), season, year },
    });
  const viewManga = () =>
    navigate({
      to: "/manga",
      search: { q, format: SEARCH_MANGA_FORMAT_VALUES.find(f => f === format) },
    });
  const viewCharacters = () => navigate({ to: "/characters", search: { q } });

  return (
    <>
      <main className="relative min-h-screen px-4 py-6 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50"
        >
          <div className="absolute left-16 top-10 h-80 w-80 rounded-full bg-primary/10 blur-[150px]" />
          <div className="absolute bottom-10 right-8 h-64 w-64 rounded-full bg-rose-500/15 blur-[160px]" />
        </div>

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold wrap-anywhere">{title}</h1>
              {q && label && (
                <p className="mt-1 text-sm text-muted-foreground">{label}</p>
              )}
            </div>
            {scopes.length > 0 && (
              <Button variant="outline" className="h-11" onClick={handleClear}>
                {t(q ? "results.clearQuery" : "clearFilters")}
              </Button>
            )}
          </header>

          {scopes.length ? (
            <div className="flex flex-col gap-8">
              {scopes.includes("anime") && (
                <CategorySection
                  category="anime"
                  named={!!q}
                  queryResult={animeQuery}
                  skeleton={<MediaGridSkeleton />}
                  onViewAll={viewAnime}
                  render={(items) => <MediaGrid items={items} onSelect={handleSelectAnime} />}
                />
              )}
              {scopes.includes("manga") && (
                <CategorySection
                  category="manga"
                  named={!!q}
                  queryResult={mangaQuery}
                  skeleton={<MediaGridSkeleton />}
                  onViewAll={viewManga}
                  render={(items) => <MediaGrid items={items} onSelect={handleSelectManga} />}
                />
              )}
              {scopes.includes("characters") && (
                <CategorySection
                  category="characters"
                  named={!!q}
                  queryResult={charactersQuery}
                  skeleton={<CharacterGridSkeleton />}
                  onViewAll={viewCharacters}
                  render={(items) => <CharacterGrid items={items} onSelect={handleSelectCharacter} />}
                />
              )}
            </div>
          ) : (
            <SearchStart />
          )}
        </div>
      </main>

      <MediaDetailPanel
        media={activeMedia?.media}
        open={isMediaPanelOpen}
        onClose={closeMediaPanel}
        onAddToWatchlist={activeWatchlist?.onAddToWatchlist}
        addLabel={activeWatchlist?.addLabel}
        addHelperText={activeWatchlist?.addHelperText}
        addIsLoading={activeWatchlist?.addIsLoading}
      />

      <CharacterDetailPanel
        character={activeCharacter ?? undefined}
        open={isCharacterPanelOpen}
        onClose={closeCharacterPanel}
      />
    </>
  );
}

function SearchStart() {
  const { t } = usePageTranslation("search");
  return (
    <div className="search-start">
      <p>{t("results.start")}</p>
      <nav aria-label={t("scope")} className="search-scenes">
        {SEARCH_CATEGORY_VALUES.map((category) => (
          <Link key={category} to={`/${category}`} search={{}}>
            <span>{t("scopes." + category)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

interface CategorySectionProps<T> {
  category: SearchCategory;
  /** Matching a name, rather than browsing by popularity. */
  named: boolean;
  queryResult: UseQueryResult<
    { items: T[]; pageInfo: { hasNextPage: boolean } },
    Error
  >;
  skeleton: ReactNode;
  onViewAll: () => void;
  render: (items: T[]) => ReactNode;
}

function CategorySection<T>({
  category,
  named,
  queryResult,
  skeleton,
  onViewAll,
  render,
}: CategorySectionProps<T>) {
  const { t } = usePageTranslation("search");
  const { data, isPending, error, refetch, isFetching } = queryResult;
  const items = data?.items ?? [];
  const scope = t("scopes." + category);
  const viewAll = (
    <Button type="button" variant="outline" className="h-11 rounded-2xl" onClick={onViewAll}>
      {t("results.viewAll", { scope })}
    </Button>
  );

  return (
    <section
      aria-label={scope}
      className="space-y-6 rounded-2xl border border-border/60 bg-card/70 p-4 shadow-(--shadow-elevated) sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{scope}</h2>
          {items.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {[
                !named && t("results.popular"),
                t("results.showing", { count: items.length }),
                data?.pageInfo.hasNextPage && t("results.more"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isFetching ? (
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 motion-safe:animate-spin" />
              {t("results.updating")}
            </span>
          ) : null}
          {items.length > 0 && viewAll}
        </div>
      </div>

      {isPending ? skeleton : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-3xl border border-destructive/40 bg-destructive/5 p-5 md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
            <div>
              <h3 className="text-lg font-semibold">{t("results.failed")}</h3>
              <p className="text-sm text-muted-foreground">
                {requestErrorLabel(t, error)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="button" className="h-11" onClick={() => refetch()}>
              {t("results.retry")}
            </Button>
            {viewAll}
          </div>
        </div>
      ) : null}

      {data && !error && !items.length ? (
        <div className="rounded-3xl border border-border/60 bg-background/40 p-8 text-center">
          <SearchIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <h3 className="mt-4 text-xl font-semibold">{t("results.empty")}</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(named ? "results.emptyNamed" : "results.emptyBrowse")}
          </p>
        </div>
      ) : null}

      {items.length ? render(items) : null}
    </section>
  );
}
