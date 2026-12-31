import { SEARCH_ANIME_FORMAT_VALUES } from "@/lib/constants/search";
import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useSuspenseInfiniteQuery,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Activity, Film, RefreshCw, Sparkles, Wand2 } from "@/lib/icons";
import { useMemo, useState } from "react";
import { z } from "zod";

import { PendingComponent } from "@/components/helpers/PendingComponent";
import { RouteErrorBoundary } from "@/components/helpers/RouteErrorBoundary";
import { HighlightCard } from "@/components/media/highlight-card";
import {
  MediaDetailPanel,
  type MediaDetailData,
} from "@/components/media/media-detail-panel";
import { InfiniteMediaGrid } from "@/components/media/infinite-media-grid";
import { MediaGridSkeleton } from "@/components/media/media-grid";
import { SearchResultsPanel } from "@/components/search/search-results-panel";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { fetchAnimeSearch, fetchTrendingAnime } from "@/data/queries/anime";
import { useSpotlightDeck } from "@/hooks/use-spotlight-deck";
import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import { deriveRelatedResults } from "@/lib/search-helpers";
import { queryParam, seasonParam, yearParam } from "@/lib/search-params";

const trendingAnimeInfiniteQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: ["anime", "trending", "infinite"],
    queryFn: ({ pageParam }) => fetchTrendingAnime(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 5,
  });

const searchSchema = z.object({
  format: z.enum(SEARCH_ANIME_FORMAT_VALUES).optional().catch(undefined),
  season: seasonParam,
  year: yearParam,
  q: queryParam,
});

const hasSearch = ({ q, format, season, year }: z.infer<typeof searchSchema>) =>
  Boolean(q || format || season || year);

const searchAnimeInfiniteQueryOptions = (query: string | undefined, { format, season, year }: z.infer<typeof searchSchema>) =>
  infiniteQueryOptions({
    queryKey: ["anime", "search", query, format, season, year],
    queryFn: ({ pageParam }) => fetchAnimeSearch(query, pageParam, 24, { format, season, seasonYear: year }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 2,
  });

export const Route = createFileRoute("/anime")({
  validateSearch: (search) => searchSchema.parse(search ?? {}),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps: resolvedSearch, preload }) => {
    const tasks = [
      context.queryClient.prefetchInfiniteQuery(
        trendingAnimeInfiniteQueryOptions(),
      ),
    ];

    if (hasSearch(resolvedSearch) && (preload || import.meta.env.SSR)) {
      tasks.push(
        context.queryClient.prefetchInfiniteQuery(
          searchAnimeInfiniteQueryOptions(resolvedSearch.q, resolvedSearch),
        ),
      );
    }

    return Promise.all(tasks);
  },
  component: AnimeRoute,
  pendingComponent: PendingComponent,
  errorComponent: (props) => (
    <RouteErrorBoundary
      {...props}
      title="Anime grid took a direct hit"
      description="We couldn't fetch AniList's trending anime. Retry the request or jump to another destination."
    />
  ),
});

function AnimeRoute() {
  const navigate = useNavigate();
  const {
    data,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    error,
    fetchNextPage,
    hasNextPage,
  } = useSuspenseInfiniteQuery(trendingAnimeInfiniteQueryOptions());
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activeMedia, setActiveMedia] = useState<MediaDetailData | undefined>();
  const watchlistActions = useWatchlistAdd({
    kind: "ANIME",
    activeMediaId: activeMedia?.id,
  });
  const filters = Route.useSearch();
  const { q: searchQuery } = filters;
  const normalizedSearchQuery = searchQuery ?? "";
  const shouldShowSearch = hasSearch(filters);
  const {
    data: searchData,
    status: searchStatus,
    isFetching: isSearchFetching,
    isFetchingNextPage: isSearchFetchingNextPage,
    fetchNextPage: fetchSearchNextPage,
    hasNextPage: hasSearchNextPage,
    isError: searchFailed,
    isFetchNextPageError: searchNextFailed,
    error: searchError,
    refetch: refetchSearch,
  } = useInfiniteQuery({
    ...searchAnimeInfiniteQueryOptions(searchQuery, filters),
    enabled: shouldShowSearch,
  });

  const { spotlightItems, shuffleSpotlights } = useSpotlightDeck(
    data.pages[0]?.items ?? [],
  );
  const isSearchError = searchFailed && !searchNextFailed;
  const allSearchItems = searchData?.pages.flatMap((p) => p.items) ?? [];

  const { suggestions: relatedSuggestions } = useMemo(
    () =>
      deriveRelatedResults(
        allSearchItems,
        normalizedSearchQuery,
        (item) => [item.title],
        { limit: 6 },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchData, normalizedSearchQuery],
  );

  const handleSelect = (media: MediaDetailData) => {
    setActiveMedia(media);
    setIsPanelOpen(true);
  };

  const closePanel = () => {
    setIsPanelOpen(false);
  };

  const handleClearSearch = () => {
    navigate({
      to: "/anime",
      search: searchQuery ? { ...filters, q: undefined } : {},
    });
  };

  return (
    <main className="relative min-h-screen px-4 py-10 md:px-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-50"
      >
        <div className="absolute inset-x-0 top-10 mx-auto h-64 max-w-5xl rounded-full bg-amber-500/10 blur-[150px]" />
        <div className="absolute bottom-10 left-8 h-48 w-48 rounded-full bg-yellow-500/10 blur-3xl" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7">
        {shouldShowSearch ? (
          <SearchResultsPanel
            query={searchQuery}
            filters={filters}
            count={allSearchItems.length}
            hasMore={hasSearchNextPage}
            isSearching={isSearchFetching && !isSearchFetchingNextPage}
            isPending={searchStatus === "pending"}
            skeleton={<MediaGridSkeleton />}
            error={isSearchError ? searchError : null}
            onRetry={() => refetchSearch()}
            onClear={handleClearSearch}
            suggestions={
              searchQuery && relatedSuggestions.length
                ? {
                    items: relatedSuggestions,
                    getLabel: (item) => item.title,
                    onSelect: (item) =>
                      navigate({
                        to: "/anime",
                        search: { ...filters, q: item.title },
                      }),
                  }
                : undefined
            }
          >
          <InfiniteMediaGrid
            pages={searchData?.pages ?? []}
            onSelect={handleSelect}
            fetchNextPage={fetchSearchNextPage}
            hasNextPage={hasSearchNextPage}
            isFetchingNextPage={isSearchFetchingNextPage}
            nextPageError={searchNextFailed ? searchError : null}
          />
          </SearchResultsPanel>
        ) : spotlightItems.length ? (
          <section className="space-y-4">
            <Carousel
              singleSlide
              className="overflow-hidden rounded-2xl border border-border/60 bg-card/70 shadow-(--shadow-immersive)"
              opts={{ loop: true, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } }}
            >
              <CarouselContent className="self-stretch">
                {spotlightItems.map((spotlight, index) => (
                  <CarouselItem key={index} className="self-stretch">
                    <article className="relative h-full overflow-hidden rounded-2xl">
                      <div className="absolute inset-0">
                        <Image
                          src={spotlight.bannerImage ?? spotlight.coverImage}
                          alt={`${spotlight.title} banner art`}
                          width={1600}
                          height={600}
                          className="h-full w-full object-cover opacity-70"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-linear-to-r from-black/90 via-black/70 to-black/40" />
                      </div>
                      <div className="relative grid grid-cols-1 gap-5 px-4 py-7 h-full lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:px-12 md:py-14">
                        <div className="min-w-0 space-y-4 text-white wrap-anywhere">
                          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs uppercase tracking-[0.35em] text-white/70">
                            <Sparkles className="h-4 w-4" />
                            Trending spotlight
                          </p>
                          <h1 className="text-3xl font-black leading-tight md:text-4xl">
                            {spotlight.title}
                          </h1>
                          <p className="text-sm text-white/95 md:text-base line-clamp-3">
                            {spotlight.description ??
                              "Dive into the latest cinematic anime experiences curated straight from AniList's live charts."}
                          </p>

                          <div className="hidden flex-wrap gap-3 text-xs uppercase tracking-wider text-white/95 lg:flex">
                            {spotlight.genres.slice(0, 3).map((genre) => (
                              <span
                                key={genre}
                                className="rounded-full border border-white/20 bg-white/10 px-4 py-1"
                              >
                                {genre}
                              </span>
                            ))}
                          </div>

                          <div className="flex flex-wrap gap-4 pb-2 md:pb-0">
                            <Button
                              type="button"
                              className="h-11 rounded-2xl px-4 text-base"
                              onClick={() => handleSelect(spotlight)}
                              data-carousel-interactive="true"
                            >
                              <Film className="h-5 w-5" />
                              Open Full Details
                            </Button>

                            <Button
                              type="button"
                              variant="icon"
                              className="h-11 rounded-2xl border border-white/40 bg-black/60 px-4 text-base text-white hover:bg-black/85"
                              data-carousel-interactive="true"
                              onClick={shuffleSpotlights}
                            >
                              <Wand2 className="h-5 w-5" />
                              Shuffle spotlight
                            </Button>
                          </div>
                        </div>

                        <div className="hidden content-center gap-3 lg:grid xl:grid-cols-2">
                          <HighlightCard
                            label="Audience score"
                            value={
                              spotlight.averageScore
                                ? `${spotlight.averageScore}%`
                                : "N/A"
                            }
                            icon={
                              <Activity className="h-5 w-5 text-yellow-300" />
                            }
                          />
                          <HighlightCard
                            label="Episodes"
                            value={
                              spotlight.episodes
                                ? `${spotlight.episodes} ep`
                                : "TBD"
                            }
                            icon={<Film className="h-5 w-5 text-sky-300" />}
                          />
                          <HighlightCard
                            label="Status"
                            value={spotlight.status ?? "TBD"}
                            icon={
                              <Sparkles className="h-5 w-5 text-emerald-300" />
                            }
                          />
                          <HighlightCard
                            label="Season"
                            value={
                              spotlight.seasonYear
                                ? `${spotlight.season ?? ""} ${
                                    spotlight.seasonYear
                                  }`.trim()
                                : spotlight.season ?? "TBA"
                            }
                            icon={<Wand2 className="h-5 w-5 text-violet-300" />}
                          />
                        </div>
                      </div>
                    </article>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-1 hidden size-10 md:flex" />
              <CarouselNext className="right-1 hidden size-10 md:flex" />
            </Carousel>
          </section>
        ) : null}

        <section className="space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
                ANIList Live Charts
              </p>
              <h2 className="mt-2 text-3xl font-bold">
                {shouldShowSearch
                  ? "Stay for what's trending this week"
                  : "Cinematic cards built for binge planning"}
              </h2>
            </div>
            {isFetching && !isFetchingNextPage ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 text-xs uppercase tracking-[0.35em] text-muted-foreground">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Updating
              </span>
            ) : null}
          </div>

          <InfiniteMediaGrid
            pages={data.pages}
            onSelect={handleSelect}
            fetchNextPage={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            nextPageError={isFetchNextPageError ? error : null}
          />
        </section>
      </div>

      <MediaDetailPanel
        media={activeMedia}
        open={isPanelOpen}
        onClose={closePanel}
        onAddToWatchlist={watchlistActions.onAddToWatchlist}
        addIsLoading={watchlistActions.addIsLoading}
        addLabel={watchlistActions.addLabel}
        addHelperText={watchlistActions.addHelperText}
      />
    </main>
  );
}
