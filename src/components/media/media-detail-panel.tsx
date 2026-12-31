import { useDetailFocus } from "@/hooks/use-detail-focus";
import { Image } from "@unpic/react";
import { Calendar, Clock, Flame, Play, Sparkles, Star, X } from "@/lib/icons";
import { type ComponentType, lazy, Suspense } from "react";

import { usePageTranslation } from "@/lib/i18n";

import { Button } from "@/components/ui/button";
import * as Dialog from "@radix-ui/react-dialog";

import type { MediaCardData } from "./media-card";

const WhereToWatch = lazy(() => import("./where-to-watch"));

export type MediaDetailData = MediaCardData & {
  kind?: "ANIME";
  bannerImage?: string;
  season?: string;
  seasonYear?: number;
  description?: string;
};

type MediaDetailPanelProps = {
  media?: MediaDetailData;
  open: boolean;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
  onAddToWatchlist?: (media: MediaDetailData) => void;
  addLabel?: string;
  addIsLoading?: boolean;
  addDisabled?: boolean;
  addHelperText?: string;
};

type DetailStat = {
  key: string;
  icon: ComponentType<{ className?: string }>;
  value?: string | number;
};

export function MediaDetailPanel({
  media,
  open,
  onClose,
  onCloseAutoFocus,
  onAddToWatchlist,
  addLabel,
  addIsLoading = false,
  addDisabled = false,
  addHelperText,
}: MediaDetailPanelProps) {
  const { t, language } = usePageTranslation();
  const focus = useDetailFocus(onCloseAutoFocus);
  if (!media) return null;

  const seasonLabel = [
    media.season && t("search:seasons." + media.season),
    media.seasonYear,
  ]
    .filter(Boolean)
    .join(" ");
  const stats: DetailStat[] = [
    {
      key: "score",
      icon: Star,
      value:
        media.averageScore &&
        t("details.scoreValue", { value: Math.round(media.averageScore) }),
    },
    {
      key: "popularity",
      icon: Flame,
      value:
        media.popularity &&
        Intl.NumberFormat(language, { notation: "compact" }).format(
          media.popularity,
        ),
    },
    {
      key: media.episodeLabel ?? "Episodes",
      icon: Play,
      value: media.episodes && media.episodes.toLocaleString(language),
    },
    {
      key: "runtime",
      icon: Clock,
      value: media.duration && t("units.min", { count: media.duration }),
    },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={next => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65" />
        <Dialog.Content {...focus} aria-describedby={undefined} aria-label={t("details.label", { title: media.title })}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92dvh] w-[calc(100%-2rem)] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-border/60 bg-background text-[var(--slate-12)] shadow-(--shadow-immersive)">
          <div className="flex shrink-0 items-center justify-between border-b border-border py-1 pr-2 pl-5">
            <span className="flex items-center gap-2 text-xs font-semibold tracking-wider">
              <Sparkles className="size-4 text-primary" />
              {[media.format && t("search:formats." + media.format), media.status && t("status." + media.status)].filter(Boolean).join(" · ") || t("details.fallback")}
            </span>
            <Button
              size="icon"
              variant="icon"
              className="size-11 rounded-full bg-[var(--slate-4)] text-[var(--slate-12)] hover:bg-[var(--slate-6)]"
              onClick={onClose}
              aria-label={t("details.close")}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain" data-slot="detail-scroll">
        <header className="relative flex min-h-[min(14rem,26dvh)] flex-col justify-end overflow-hidden pt-8 pb-4">
          <Image
            src={media.bannerImage ?? media.coverImage}
            alt={media.title}
            width={1600}
            height={600}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/55 to-black/90" />

          <div className="relative flex flex-col gap-2 px-6 text-white md:flex-row md:items-end md:justify-between">
            <div>
              {media.studios?.[0] && <p className="text-sm uppercase tracking-widest text-white">
                {media.studios[0]}
              </p>}
              <Dialog.Title className="mt-1 text-xl leading-tight font-black wrap-anywhere md:text-4xl">
                {media.title}
              </Dialog.Title>
            </div>
            {seasonLabel ? (
              <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-black/30 px-4 py-2 text-sm uppercase tracking-wide">
                <Calendar className="h-4 w-4" />
                {seasonLabel}
              </div>
            ) : null}
          </div>
        </header>

        <div className="grid shrink-0 grid-cols-1 gap-6 px-4 py-5 wrap-anywhere md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-10 md:px-10 md:py-8">
          <section className="space-y-6 pr-2">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                {t("details.synopsis")}
              </h3>
              <p className="text-base leading-7 whitespace-pre-line text-[var(--slate-11)]">
                {media.description || t("details.noSynopsis")}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                {t("details.genres")}
              </h3>
              <div className="flex flex-wrap gap-2">
                {!media.genres?.length && <p className="text-sm">{t("details.noGenres")}</p>}
                {media.genres?.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-border/80 bg-background/50 px-4 py-1 text-xs uppercase tracking-wide text-foreground/80"
                  >
                    {t("genres." + genre, genre)}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="order-first space-y-5 md:order-none">
            {media.kind === "ANIME" && media.status === "NOT_YET_RELEASED" && (
              <p className="rounded-2xl border border-border bg-card p-4 text-sm">{t("details.unreleased")}</p>
            )}
            {open && media.kind === "ANIME" && media.status !== "NOT_YET_RELEASED" && (
              <Suspense fallback={<div className="min-h-32" aria-busy="true" />}>
                <WhereToWatch id={media.id} title={media.title} />
              </Suspense>
            )}
            {onAddToWatchlist ? (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant={media.kind === "ANIME" ? "outline" : "default"}
                  className="h-11 w-full justify-center rounded-2xl"
                  onClick={() => onAddToWatchlist(media)}
                  disabled={addDisabled || addIsLoading}
                >
                  {addLabel ?? t("watchlist:add")}
                </Button>
                {addHelperText ? (
                  <p className="text-xs text-muted-foreground">
                    {addHelperText}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              {stats.map(({ key, icon: Icon, value }) =>
                value ? (
                  <div
                    key={key}
                    className="rounded-3xl border border-border/60 bg-card/60 px-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Icon className="h-4 w-4 shrink-0 text-primary" />
                      {t("details." + key)}
                    </div>
                    <p className="mt-2 text-base font-semibold lg:text-lg">{value}</p>
                  </div>
                ) : null,
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
                {t(media.credits ? "details.credits" : "details.studios")}
              </h3>
              {media.credits ? (
                <dl className="space-y-3">
                  {media.credits.map(({ id, name, roles }) => (
                    <div key={id}>
                      <dt className="font-semibold">{name}</dt>
                      <dd className="text-sm text-muted-foreground">{roles.join(" · ")}</dd>
                    </div>
                  ))}
                  {!media.credits.length && <div><dt>{t("details.noCredits")}</dt><dd /></div>}
                </dl>
              ) : (
                <p className="text-sm">{media.studios?.join(" · ") || t("details.noStudio")}</p>
              )}
            </div>
          </section>
        </div>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
