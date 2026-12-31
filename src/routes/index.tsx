import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  moodSchema,
  moods,
  minutesSchema,
  trendingAnimeInfiniteQueryOptions,
} from "@/components/home/discovery";
import { Spotlight } from "@/components/home/spotlight";
import { Roulette } from "@/components/home/roulette";
import "@/components/home/home.css";
import { z } from "zod";
import { Button } from "@/components/ui/button";

import { lazy, Suspense, useState } from "react";
import { usePageTranslation } from "@/lib/i18n";

import { PendingComponent } from "@/components/helpers/PendingComponent";
import { RouteErrorBoundary } from "@/components/helpers/RouteErrorBoundary";
import { PosterGrid } from "@/components/home/poster-grid";
import {
  MediaDetailPanel,
  type MediaDetailData,
} from "@/components/media/media-detail-panel";
import { SearchBar } from "@/components/ui/search-bar";

import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import { useAuth } from "@/hooks/useAuth";

const WatchlistShelf = lazy(() =>
  import("@/components/watchlist/watchlist-shelf").then(module => ({ default: module.WatchlistShelf })),
);

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    mood: moodSchema.optional().catch(undefined),
    roulette: moodSchema.optional().catch(undefined),
    minutes: minutesSchema.optional().catch(undefined),
  }),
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
  const { t } = usePageTranslation("home");
  const { mood = "all", roulette, minutes } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError, error } =
    useSuspenseInfiniteQuery(trendingAnimeInfiniteQueryOptions(mood));
  const [activeMedia, setActiveMedia] = useState<MediaDetailData | undefined>();

  const watchlistActions = useWatchlistAdd({
    kind: "ANIME",
    activeMediaId: activeMedia?.id,
  });
  const items = data.pages[0]?.items ?? [];
  const handleSelect = (media: MediaDetailData) => setActiveMedia(media);

  return (
    <div className="senkou-home min-h-screen">
      <div className="relative">
        <div className="home-tools">
          <SearchBar />
          <Roulette
            mood={mood}
            activeMood={roulette}
            open={!!roulette && !activeMedia}
            minutes={minutes}
            preview={items}
            onSelect={handleSelect}
            onChange={(nextMood, limit) =>
              navigate({
                search: {
                  mood: mood === "all" ? undefined : mood,
                  roulette: nextMood,
                  minutes: limit,
                },
                replace: true,
                resetScroll: false,
              })
            }
          />
        </div>
        <Spotlight key={mood} items={items} onSelect={handleSelect} />
      </div>
      <div className="home-shelves">
        {user ? (
          <Suspense
            fallback={<div className="min-h-48" aria-busy="true" />}
          >
            <WatchlistShelf />
          </Suspense>
        ) : null}

        <section className="home-trending">
          <div className="home-filters">
            <h2>{t("trending")}</h2>
            <nav aria-label={t("moods.label")} className="flex flex-wrap gap-2">
              {moodSchema.options.map((key) => {
                const [Icon] = moods[key];
                return (
                  <Button
                    key={key}
                    asChild
                    variant={key === mood ? "default" : "outline"}
                    className="mood-chip"
                  >
                    <Link
                      to="/"
                      search={{ mood: key === "all" ? undefined : key }}
                      activeOptions={{ exact: true }}
                      resetScroll={false}
                      preload={false}
                    >
                      <Icon
                        aria-hidden
                        weight={key === mood ? "fill" : "regular"}
                      />
                      {t(`moods.${key}`)}
                    </Link>
                  </Button>
                );
              })}
            </nav>
          </div>
          {!items.length && <p role="status">{t("empty")}</p>}
          <PosterGrid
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
        open={!!activeMedia}
        onClose={() => setActiveMedia(undefined)}
        onAddToWatchlist={watchlistActions.onAddToWatchlist}
        addIsLoading={watchlistActions.addIsLoading}
        addLabel={watchlistActions.addLabel}
        addHelperText={watchlistActions.addHelperText}
      />
    </div>
  );
}
