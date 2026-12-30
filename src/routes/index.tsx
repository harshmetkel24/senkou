import { infiniteQueryOptions, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Coffee, Heart, Lightning, MaskHappy, Detective, TrendUp } from "@phosphor-icons/react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Image } from "@unpic/react";
import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";

import { PendingComponent } from "@/components/helpers/PendingComponent";
import { RouteErrorBoundary } from "@/components/helpers/RouteErrorBoundary";
import { InfiniteMediaGrid } from "@/components/media/infinite-media-grid";
import {
  MediaDetailPanel,
  type MediaDetailData,
} from "@/components/media/media-detail-panel";
import { SearchBar } from "@/components/ui/search-bar";
import {
  WatchlistShelf,
  WatchlistShelfSkeleton,
} from "@/components/watchlist/watchlist-shelf";
import { fetchTrendingAnime, type AnimeListItem } from "@/data/queries/anime";
import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import { useAuth } from "@/hooks/useAuth";

const moodSchema = z.enum(["all", "unwind", "laugh", "rush", "romance", "mystery"]);
const moods = {
  all: [TrendUp, undefined],
  unwind: [Coffee, "Slice of Life"],
  laugh: [MaskHappy, "Comedy"],
  rush: [Lightning, "Action"],
  romance: [Heart, "Romance"],
  mystery: [Detective, "Mystery"],
} as const;

const trendingAnimeInfiniteQueryOptions = (mood: z.infer<typeof moodSchema> = "all") =>
  infiniteQueryOptions({
    queryKey: mood === "all"
      ? ["anime", "trending", "infinite"]
      : ["anime", "trending", "infinite", mood],
    queryFn: ({ pageParam }) => fetchTrendingAnime(pageParam, 20, moods[mood][1]),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage
        ? lastPage.pageInfo.currentPage + 1
        : undefined,
    staleTime: 1000 * 60 * 5,
  });

export const Route = createFileRoute("/")({
  validateSearch: z.object({ mood: moodSchema.optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ mood: search.mood }),
  loader: ({ context, deps }) =>
    context.queryClient.prefetchInfiniteQuery(
      trendingAnimeInfiniteQueryOptions(deps.mood),
    ),
  component: App,
  pendingComponent: PendingComponent,
  errorComponent: (props) => (
    <RouteErrorBoundary
      {...props}
      title="We couldn't render the home showcase"
      description="Trending picks failed to load. The sidebar still works, so hop to another section or try again."
    />
  ),
});

function App() {
  const { t } = useTranslation("home");
  const { mood = "all" } = Route.useSearch();
  const { user } = useAuth();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSuspenseInfiniteQuery(trendingAnimeInfiniteQueryOptions(mood));
  const [activeMedia, setActiveMedia] = useState<MediaDetailData | undefined>();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const watchlistActions = useWatchlistAdd({
    kind: "ANIME",
    activeMediaId: activeMedia?.id,
  });
  const heroPlaceholders = buildHeroSearchPlaceholders(
    data.pages[0]?.items ?? [],
  );

  const handleSelect = (media: MediaDetailData) => {
    setActiveMedia(media);
    setIsPanelOpen(true);
  };

  return (
    <div className="relative min-h-screen">
      <div className="flex flex-col items-center justify-center px-6 py-12">
        {/* Logo and Title */}
        <div className="mb-10 text-center animate-fade-in">
          <Image
            src="/senkou-full.png"
            alt="Senkou Logo"
            width={1024}
            height={1024}
            className="w-24 h-24 md:w-32 md:h-32 mx-auto mb-6"
          />
          <h1 className="text-4xl md:text-6xl font-black mb-4 uppercase tracking-[-0.08em]">
            {t("welcome")}
          </h1>
          <p className="mx-auto max-w-2xl text-lg md:text-xl text-muted-foreground font-light">
            {t("subtitle")}
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full justify-center flex mb-6">
          <SearchBar variant="hero" placeholderSuggestions={heroPlaceholders} />
        </div>

        {user ? (
          <Suspense
            fallback={<WatchlistShelfSkeleton displayName={user.displayName} />}
          >
            <WatchlistShelf />
          </Suspense>
        ) : null}

        {/* Trending Anime */}
        <section className="w-full max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-6">
            {t("trending")}
          </h2>
          <nav aria-label={t("moods.label")} className="mb-6 flex flex-wrap justify-center gap-2">
            {moodSchema.options.map((key) => {
              const [Icon] = moods[key];
              return (
                <Button key={key} asChild variant={key === mood ? "default" : "outline"}
                  className="h-11 rounded-full motion-reduce:transition-none">
                  <Link to="/" search={{ mood: key === "all" ? undefined : key }}
                    activeOptions={{ exact: true }} resetScroll={false} preload={false}>
                    <Icon aria-hidden weight={key === mood ? "fill" : "regular"} />
                    {t(`moods.${key}`)}
                  </Link>
                </Button>
              );
            })}
          </nav>
          <InfiniteMediaGrid
            pages={data.pages}
            onSelect={handleSelect}
            fetchNextPage={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
          />
        </section>
      </div>
      <MediaDetailPanel
        media={activeMedia}
        open={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        onAddToWatchlist={watchlistActions.onAddToWatchlist}
        addIsLoading={watchlistActions.addIsLoading}
        addLabel={watchlistActions.addLabel}
        addHelperText={watchlistActions.addHelperText}
      />
    </div>
  );
}

const HERO_PLACEHOLDER_SEEDS = ["One Piece", "Frieren", "Gojo Satoru"] as const;

function buildHeroSearchPlaceholders(animeItems: AnimeListItem[]): string[] {
  const animeTitles = animeItems.map((item) => item.title).filter(Boolean);
  const used = new Set<string>();
  const placeholders: string[] = [];

  const pickFromPool = (seed: string, pool: string[]) => {
    if (!pool.length) return seed;
    const loweredSeed = seed.toLowerCase();
    const match = pool.find((title) =>
      title.toLowerCase().includes(loweredSeed)
    );
    if (match) return match;
    const fallback = pool.find((title) => {
      const normalized = normalizePlaceholderTerm(title).toLowerCase();
      return normalized.length > 0 && !used.has(normalized);
    });
    return fallback ?? seed;
  };

  HERO_PLACEHOLDER_SEEDS.forEach((seed) => {
    const term = pickFromPool(seed, animeTitles);
    const normalized = normalizePlaceholderTerm(term);
    if (!normalized) return;
    const key = normalized.toLowerCase();
    if (used.has(key)) return;
    used.add(key);
    placeholders.push(`Search ${normalized}...`);
  });

  if (placeholders.length < HERO_PLACEHOLDER_SEEDS.length) {
    for (const title of animeTitles) {
      if (placeholders.length >= HERO_PLACEHOLDER_SEEDS.length) break;
      const normalized = normalizePlaceholderTerm(title);
      const key = normalized.toLowerCase();
      if (!normalized || used.has(key)) continue;
      used.add(key);
      placeholders.push(`Search ${normalized}...`);
    }
  }

  return placeholders;
}

function normalizePlaceholderTerm(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  const separators = [":", " - "];
  let candidate = trimmed;
  for (const separator of separators) {
    const index = candidate.indexOf(separator);
    if (index > 0) {
      candidate = candidate.slice(0, index).trim();
    }
  }
  return candidate.trim();
}
