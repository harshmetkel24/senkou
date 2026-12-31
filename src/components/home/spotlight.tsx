import { SeasonDecoration } from "./season-decoration";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkSimple,
  Check,
  Info,
  Lightning,
  Star,
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { usePageTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import { useAuth } from "@/hooks/useAuth";
import type { AnimeListItem } from "@/data/queries/anime";

interface SpotlightProps {
  items: AnimeListItem[];
  onSelect: (item: AnimeListItem) => void;
}

export function Spotlight({ items, onSelect }: SpotlightProps) {
  const { t } = usePageTranslation("home");
  const { user } = useAuth();
  const [index, setIndex] = useState(0);
  const banners = items.filter((item) => item.bannerImage);
  const deck = (banners.length ? banners : items).slice(0, 4);
  const current = index % (deck.length || 1);
  const title = deck[current];
  const watchlist = useWatchlistAdd({
    kind: "ANIME",
    activeMediaId: title?.id,
  });
  if (!title) return <div className="h-24" />;

  return (
    <section className="spotlight" aria-label={t("spotlight")}>
      <img
        key={title.id}
        className="spotlight-art"
        alt=""
        fetchPriority="high"
        src={title.bannerImage ?? title.coverImage}
        onError={(event) => {
          if (event.currentTarget.src !== title.coverImage)
            event.currentTarget.src = title.coverImage;
        }}
      />
      <SeasonDecoration />
      <div className="spotlight-body">
        <div aria-live="polite" aria-atomic="true">
          <div className="spotlight-kicker">
            <Lightning weight="fill" aria-hidden />
            {t("spotlight")}
          </div>
          <h1 className={title.title.length > 24 ? "long-title" : ""}>
            {title.title}
          </h1>
          <div className="spotlight-stats">
            {title.averageScore && (
              <span>
                <Star aria-hidden weight="fill" />
                {title.averageScore}%
              </span>
            )}
            {[
              title.seasonYear,
              title.format && t(`format.${title.format}`, title.format),
              ...title.genres
                .slice(0, 2)
                .map((genre) => t("common:genres." + genre, genre)),
            ]
              .filter(Boolean)
              .map((value) => (
                <span key={value}>{value}</span>
              ))}
          </div>
          <p>{title.description?.split("\n")[0]}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button className="spotlight-info" onClick={() => onSelect(title)}>
            <Info weight="bold" aria-hidden />
            {t("details")}
          </Button>
          {user ? (
            <Button
              className="spotlight-save"
              variant="icon"
              disabled={watchlist.addIsLoading}
              aria-pressed={watchlist.isInWatchlist}
              aria-label={watchlist.addLabel}
              title={watchlist.addLabel}
              onClick={() => watchlist.onAddToWatchlist(title)}
            >
              {watchlist.isInWatchlist ? <Check /> : <BookmarkSimple />}
            </Button>
          ) : (
            <Button className="spotlight-save" variant="icon" asChild>
              <Link to="/login" title={t("signIn")} aria-label={t("signIn")}>
                <BookmarkSimple />
              </Link>
            </Button>
          )}
        </div>
      </div>
      {deck.length > 1 && (
        <div className="spotlight-deck">
          <div className="deck-controls">
            <Button
              variant="icon"
              size="icon"
              aria-label={t("previous")}
              onClick={() =>
                setIndex((current + deck.length - 1) % deck.length)
              }
            >
              <ArrowLeft />
            </Button>
            <span>
              0{current + 1} <span>/ 0{deck.length}</span>
            </span>
            <Button
              variant="icon"
              size="icon"
              aria-label={t("next")}
              onClick={() => setIndex((current + 1) % deck.length)}
            >
              <ArrowRight />
            </Button>
          </div>
          <div className="deck-covers">
            {deck.map((item, i) => (
              <Button
                variant="icon"
                key={item.id}
                onClick={() => setIndex(i)}
                aria-pressed={current === i}
                aria-label={item.title}
                title={item.title}
              >
                <img src={item.coverImage} alt="" />
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
