import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useSuspenseInfiniteQuery,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CharacterPortrait } from "@/components/characters/character-portrait";
import { Heart, RefreshCw, Sparkles, Star } from "@/lib/icons";
import { useMemo, useState } from "react";
import { z } from "zod";

import type { CharacterCardData } from "@/components/characters/character-card";
import { CharacterDetailPanel } from "@/components/characters/character-detail-panel";
import { CharacterGridSkeleton } from "@/components/characters/character-grid";
import { InfiniteCharacterGrid } from "@/components/characters/infinite-character-grid";
import { PendingComponent } from "@/components/helpers/PendingComponent";
import { RouteErrorBoundary } from "@/components/helpers/RouteErrorBoundary";
import { SearchResultsPanel } from "@/components/search/search-results-panel";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  fetchCharacterSearch,
  fetchTrendingCharacters,
} from "@/data/queries/characters";
import { useSpotlightDeck } from "@/hooks/use-spotlight-deck";
import { deriveRelatedResults } from "@/lib/search-helpers";
import { queryParam } from "@/lib/search-params";

const trendingCharactersInfiniteQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: ["characters", "trending", "infinite"],
    queryFn: ({ pageParam }) => fetchTrendingCharacters(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 5,
  });

const searchSchema = z.object({
  q: queryParam,
});

const searchCharacterInfiniteQueryOptions = (query: string) =>
  infiniteQueryOptions({
    queryKey: ["characters", "search", query],
    queryFn: ({ pageParam }) => fetchCharacterSearch(query, pageParam, 24),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 2,
  });

export const Route = createFileRoute("/characters")({
  validateSearch: (search) => searchSchema.parse(search ?? {}),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps: resolvedSearch, preload }) => {
    const tasks = [
      context.queryClient.prefetchInfiniteQuery(
        trendingCharactersInfiniteQueryOptions(),
      ),
    ];

    if (resolvedSearch.q && (preload || import.meta.env.SSR)) {
      tasks.push(
        context.queryClient.prefetchInfiniteQuery(
          searchCharacterInfiniteQueryOptions(resolvedSearch.q),
        ),
      );
    }

    return Promise.all(tasks);
  },
  component: CharactersRoute,
  pendingComponent: PendingComponent,
  errorComponent: (props) => (
    <RouteErrorBoundary
      {...props}
      title="Character compendium failed to render"
      description="AniList didn't return the character data in time. Try again or switch routes via the sidebar."
    />
  ),
});

function CharactersRoute() {
  const navigate = useNavigate();
  const {
    data,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    error,
    fetchNextPage,
    hasNextPage,
  } = useSuspenseInfiniteQuery(trendingCharactersInfiniteQueryOptions());
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [activeCharacter, setActiveCharacter] = useState<
    CharacterCardData | undefined
  >();

  const { q: searchQuery } = Route.useSearch();
  const normalizedSearchQuery = searchQuery ?? "";
  const shouldShowSearch = Boolean(searchQuery);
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
    ...searchCharacterInfiniteQueryOptions(normalizedSearchQuery),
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
        (item) => [item.name, item.nativeName],
        { limit: 6 },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [searchData, normalizedSearchQuery],
  );

  const handleSelect = (character: CharacterCardData) => {
    setActiveCharacter(character);
    setIsPanelOpen(true);
  };

  const handleClearSearch = () => {
    navigate({
      to: "/characters",
      search: (prev) => ({
        ...(prev ?? {}),
        q: undefined,
      }),
    });
  };

  return (
    <main className="relative min-h-screen px-4 py-10 md:px-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60"
      >
        <div className="absolute left-10 top-16 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute bottom-8 right-12 h-72 w-72 rounded-full bg-pink-500/15 blur-[160px]" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7">
        {shouldShowSearch ? (
          <SearchResultsPanel
            query={searchQuery}
            count={allSearchItems.length}
            hasMore={hasSearchNextPage}
            isSearching={isSearchFetching && !isSearchFetchingNextPage}
            isPending={searchStatus === "pending"}
            skeleton={<CharacterGridSkeleton />}
            error={isSearchError ? searchError : null}
            onRetry={() => refetchSearch()}
            onClear={handleClearSearch}
            suggestions={
              searchQuery && relatedSuggestions.length
                ? {
                    items: relatedSuggestions,
                    getLabel: (item) => item.name,
                    onSelect: (item) =>
                      navigate({
                        to: "/characters",
                        search: (prev) => ({
                          ...(prev ?? {}),
                          q: item.name,
                        }),
                      }),
                  }
                : undefined
            }
          >
          <InfiniteCharacterGrid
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
              className="overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-(--shadow-immersive)"
              opts={{ loop: true, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } }}
            >
              <CarouselContent className="self-stretch">
                {spotlightItems.map((spotlight, index) => (
                  <CarouselItem key={index} className="self-stretch">
                    <article className="relative h-full overflow-hidden rounded-2xl">
                      <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/60 to-black/20" />
                      <div className="relative grid grid-cols-1 gap-5 px-4 py-7 h-full lg:grid-cols-[minmax(0,1fr)_280px] md:px-12 md:py-14">
                        <div className="min-w-0 space-y-4 text-white wrap-anywhere">
                          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs uppercase tracking-[0.35em] text-white/70">
                            <Sparkles className="h-4 w-4" />
                            Character spotlight
                          </p>
                          <h1 className="text-3xl font-black leading-tight md:text-4xl">
                            {spotlight.name}
                          </h1>
                          <p className="text-sm text-white/95 md:text-base line-clamp-3">
                            {spotlight.description ??
                              "From cult favorites to chart-topping leads—meet AniList's most beloved characters in real time."}
                          </p>

                          <div className="hidden flex-wrap gap-3 text-xs uppercase tracking-wider text-white/95 lg:flex">
                            {spotlight.appearances
                              .slice(0, 3)
                              .map((appearance) => (
                                <span
                                  key={appearance.id}
                                  className="rounded-full border border-white/20 bg-white/10 px-4 py-1"
                                >
                                  {appearance.title}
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
                              <Heart className="h-5 w-5" />
                              Open full profile
                            </Button>

                            <Button
                              type="button"
                              variant="icon"
                              className="h-11 rounded-2xl border border-white/40 bg-black/60 px-4 text-base text-white hover:bg-black/85"
                              data-carousel-interactive="true"
                              onClick={shuffleSpotlights}
                            >
                              <Star className="h-5 w-5" />
                              Shuffle spotlight
                            </Button>
                          </div>
                        </div>

                        <div className="order-first flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-black/70 lg:order-none">
                          <div className="relative h-56 lg:min-h-72 lg:flex-1">
                            <div className="absolute inset-0">
                              <CharacterPortrait character={spotlight} />
                            </div>
                          </div>
                          <div className="flex flex-wrap justify-center gap-2 p-2 text-xs uppercase tracking-wider text-white">
                            {spotlight.gender ? (
                              <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">
                                {spotlight.gender}
                              </span>
                            ) : null}
                            {spotlight.age ? (
                              <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">
                                Age {spotlight.age}
                              </span>
                            ) : null}
                            {spotlight.favorites ? (
                              <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1">
                                {Intl.NumberFormat("en", {
                                  notation: "compact",
                                }).format(spotlight.favorites)}{" "}
                                favs
                              </span>
                            ) : null}
                          </div>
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
                AniList Character Index
              </p>
              <h2 className="mt-2 text-3xl font-bold">
                {shouldShowSearch
                  ? "Or keep browsing beloved icons"
                  : "Your favorite voices, all in one canon"}
              </h2>
            </div>
            {isFetching && !isFetchingNextPage ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 text-xs uppercase tracking-[0.35em] text-muted-foreground">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Updating
              </span>
            ) : null}
          </div>

          <InfiniteCharacterGrid
            pages={data.pages}
            onSelect={handleSelect}
            fetchNextPage={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            nextPageError={isFetchNextPageError ? error : null}
          />
        </section>
      </div>

      <CharacterDetailPanel
        character={activeCharacter}
        open={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
      />
    </main>
  );
}
