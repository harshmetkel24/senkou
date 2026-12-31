import {
  ArrowsClockwise,
  DiceFive,
  Question,
  Star,
} from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { usePageTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { AnimeListItem } from "@/data/queries/anime";
import {
  drawTitle,
  isExtra,
  rouletteCandidates,
  moodSchema,
  moods,
  timeLimits,
  trendingAnimeInfiniteQueryOptions,
  type Mood,
} from "./discovery";

interface RouletteProps {
  mood: Mood;
  minutes?: number;
  preview: AnimeListItem[];
  onChange: (mood?: Mood, minutes?: number) => void;
  onSelect: (item: AnimeListItem) => void;
}

export function Roulette({
  open,
  activeMood,
  ...props
}: RouletteProps & { open: boolean; activeMood?: Mood }) {
  const { t } = usePageTranslation("home");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => props.onChange(next ? props.mood : undefined)}
    >
      <DialogTrigger asChild>
        <Button className="roulette-trigger" aria-label={t("roulette")}>
          <DiceFive weight="fill" aria-hidden />
          <span className="hidden sm:inline">{t("roulette")}</span>
          <span className="sm:hidden">{t("shortName")}</span>
        </Button>
      </DialogTrigger>
      {activeMood && <Round {...props} mood={activeMood} />}
    </Dialog>
  );
}

function Round({ mood, minutes, preview, onChange, onSelect }: RouletteProps) {
  const { t } = usePageTranslation("home");
  const client = useQueryClient();
  const [history, setHistory] = useState<number[]>([]);
  const [drawNumber, setDrawNumber] = useState(0);
  const [pick, setPick] = useState<AnimeListItem>();
  const [pool, setPool] = useState(preview);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<"empty" | "failed">();
  const [spinning, setSpinning] = useState(false);

  async function spin() {
    setLoading(true);
    setError(undefined);
    try {
      const data = await client.fetchInfiniteQuery(
        trendingAnimeInfiniteQueryOptions(mood, minutes),
      );
      const candidates = rouletteCandidates(data.pages[0].items);
      const result = drawTitle(candidates, history);
      if (!result) {
        setError("empty");
        return;
      }
      setPool(candidates);
      setHistory(result.history);
      setDrawNumber(n => n + 1);
      setPick(result.pick);
      setSpinning(
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    } catch {
      setError("failed");
    } finally {
      setLoading(false);
    }
  }

  const busy = loading || spinning;
  const extra = pick && isExtra(pick);
  const posters = (pick ? pool : preview).filter(
    (item) => item.id !== pick?.id,
  );
  const timeLabel = (time?: number) =>
    time ? t("minutes", { count: time }) : t("anyTime");

  return (
    <DialogContent className="roulette-panel">
      <div className="pr-7">
        <DialogTitle className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <DiceFive weight="fill" className="roulette-dice" />
          {t("roulette")}
        </DialogTitle>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
          <DialogDescription className="text-inherit opacity-80">
            {pick
              ? [
                  mood === "all" ? t("allMoods") : t(`moods.${mood}`),
                  minutes ? t("upTo", { count: minutes }) : t("anyLength"),
                ].join(" · ")
              : t("intro")}
          </DialogDescription>
          {pick && (
            <Button
              variant="link"
              className="h-8 px-0"
              disabled={busy}
              onClick={() => {
                setPick(undefined);
                setError(undefined);
              }}
            >
              {t("change")}
            </Button>
          )}
        </div>
      </div>
      <div className="reel" aria-hidden>
        <div
          className={spinning ? "reel-track rolling" : "reel-track"}
          onAnimationEnd={() => setSpinning(false)}
        >
          {Array.from({ length: 13 }, (_, i) => {
            const item = i === 9 ? pick : posters[i % posters.length];
            return item ? (
              <img key={i} src={item.coverImage} alt="" />
            ) : (
              <span key={i}>
                <Question weight="bold" />
              </span>
            );
          })}
        </div>
        <div className="reel-frame" />
        {pick && !spinning && <span key={pick.id} className="ticket-sparks">✦</span>}
      </div>
      {pick ? (
        <div className={spinning ? "min-h-32 text-center" : "pick-ticket"} role="status">
          {spinning ? (
            <p>{t("spinning")}</p>
          ) : (
            <>
              <div className="ticket-glow" style={{ backgroundColor: pick.color ?? "var(--gold)" }} />
              <span className="ticket-stub">{t("ticket")} · {String(drawNumber).padStart(2, "0")}</span>
              <h3 className="text-2xl font-bold text-balance leading-tight">
                {pick.title}
              </h3>
              <p className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
                {pick.averageScore && (
                  <span className="inline-flex items-center gap-1">
                    <Star weight="fill" />
                    {pick.averageScore}%
                  </span>
                )}
                {[
                  pick.format && t(`format.${pick.format}`, pick.format),
                  pick.seasonYear,
                  pick.duration && t("minutes", { count: pick.duration }),
                  pick.genres[0] && t("common:genres." + pick.genres[0], pick.genres[0]),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {extra ? (
                <p className="mt-3 text-sm leading-relaxed">{t("extra")}</p>
              ) : (
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed opacity-80">{pick.description}</p>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <fieldset disabled={busy}>
            <legend>{t("moods.label")}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {moodSchema.options.map((key) => {
                const [Icon] = moods[key];
                return (
                  <Button
                    variant="outline"
                    key={key}
                    aria-pressed={mood === key}
                    onClick={() => {
                      setError(undefined);
                      onChange(key, minutes);
                    }}
                  >
                    <Icon aria-hidden />
                    {t(`moods.${key}`)}
                  </Button>
                );
              })}
            </div>
          </fieldset>
          <fieldset disabled={busy}>
            <legend>{t("runtime")}</legend>
            <div className="grid grid-cols-4 gap-2">
              {[...timeLimits, undefined].map((time) => (
                <Button
                  variant="outline"
                  key={time ?? "any"}
                  aria-pressed={minutes === time}
                  onClick={() => {
                    setError(undefined);
                    onChange(mood, time);
                  }}
                >
                  {timeLabel(time)}
                </Button>
              ))}
            </div>
          </fieldset>
        </>
      )}
      {error && <p role="alert">{t(error)}</p>}
      {minutes === 10 && !busy && (error === "empty" || extra) && (
        <Button variant="link" className="h-10" onClick={() => {
          setPick(undefined);
          setError(undefined);
          onChange(mood, 25);
        }}>{t("longer")}</Button>
      )}
      <div className="flex gap-2">
        {pick && (
          <Button
            className="pick-primary"
            disabled={busy}
            onClick={() => onSelect(pick)}
          >
            {t("details")}
          </Button>
        )}
        <Button
          disabled={busy}
          className={pick ? "pick-secondary" : "pick-primary"}
          onClick={spin}
        >
          {pick ? (
            <ArrowsClockwise weight="bold" />
          ) : (
            <DiceFive weight="fill" />
          )}
          {busy ? t("spinning") : pick ? t("again") : t("spin")}
        </Button>
      </div>
    </DialogContent>
  );
}
