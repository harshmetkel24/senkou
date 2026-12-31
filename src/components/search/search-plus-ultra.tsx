import { useLoaderData } from "@tanstack/react-router";
import { ArrowRight, Check, Lightning } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  SEARCH_CATEGORY_VALUES,
  SEARCH_ANIME_FORMAT_VALUES,
  SEARCH_MANGA_FORMAT_VALUES,
  SEARCH_SEASON_VALUES,
  scopeFilters,
  type SearchCategory,
  type SearchFilters,
} from "@/lib/constants/search";

interface SearchPlusUltraPanelProps {
  id: string;
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
  /** A name or a new choice is ready to submit. */
  canApply: boolean;
  onDone: () => void;
}

export function SearchPlusUltraPanel({
  id,
  filters,
  onChange,
  canApply,
  onDone,
}: SearchPlusUltraPanelProps) {
  const { t } = useTranslation("search");
  const { categories, format, season, year } = filters;
  const anime = !categories.length || categories.includes("anime");
  const manga = !categories.length || categories.includes("manga");
  const formats = [
    ...(anime ? SEARCH_ANIME_FORMAT_VALUES : []),
    ...(manga ? SEARCH_MANGA_FORMAT_VALUES : []),
  ];
  const { currentYear } = useLoaderData({ from: "__root__" });
  const maxYear = Math.max(currentYear + 1, year ?? 0);
  const years = Array.from(
    { length: maxYear - 1940 + 1 },
    (_, index) => maxYear - index,
  );
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const reel = track.current;
    const current = reel?.querySelector<HTMLElement>('[tabindex="0"]');
    if (reel && current)
      reel.scrollLeft =
        current.offsetLeft - (reel.clientWidth - current.clientWidth) / 2;
  }, [year, anime]);

  function toggle(category: SearchCategory) {
    const next = categories.includes(category)
      ? categories.filter((c) => c !== category)
      : [...categories, category];
    onChange(scopeFilters(filters, next));
  }

  return (
    <section
      id={id}
      aria-label="Search Plus Ultra"
      className="search-spread"
      data-season-filter={season}
    >
      <div className="spread-heading">
        <h2>
          <Lightning weight="fill" aria-hidden />
          Plus Ultra
        </h2>
        <span>{t("choose")}</span>
        <button
          type="button"
          aria-pressed={!categories.length}
          onClick={() => onChange({ ...filters, categories: [] })}
        >
          {t("all")}
        </button>
      </div>
      <div
        role="group"
        aria-label={t("scope")}
        className="search-scenes"
        data-scoped={!!categories.length}
      >
        {SEARCH_CATEGORY_VALUES.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={categories.includes(category)}
            onClick={() => toggle(category)}
          >
            <span>{t("scopes." + category)}</span>
            {categories.includes(category) && (
              <Check weight="bold" aria-hidden />
            )}
          </button>
        ))}
      </div>

      {(anime || manga) && (
        <div className="spread-choices">
          <label>
            {t("format")}
            <select
              value={format ?? ""}
              onChange={(event) =>
                onChange({
                  ...filters,
                  format: formats.find((f) => f === event.target.value),
                })
              }
            >
              <option value="">{t("anyFormat")}</option>
              {formats.map((f) => (
                <option key={f} value={f}>
                  {t("formats." + f)}
                </option>
              ))}
            </select>
          </label>
          {anime && (
            <>
              <label>
                {t("season")}
                <select
                  value={season ?? ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      season: SEARCH_SEASON_VALUES.find(
                        (s) => s === event.target.value,
                      ),
                    })
                  }
                >
                  <option value="">{t("anySeason")}</option>
                  {SEARCH_SEASON_VALUES.map((s) => (
                    <option key={s} value={s}>
                      {t("seasons." + s)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("year")}
                <select
                  value={year ?? ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      year: Number(event.target.value) || undefined,
                    })
                  }
                >
                  <option value="">{t("anyYear")}</option>
                  {years.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      )}
      {anime && (
        <div
          ref={track}
          role="group"
          aria-label={t("year")}
          className="search-reel"
        >
          {years.map((y, index) => (
            <button
              key={y}
              type="button"
              tabIndex={y === (year ?? currentYear) ? 0 : -1}
              aria-pressed={year === y}
              onClick={() =>
                onChange({ ...filters, year: year === y ? undefined : y })
              }
              onKeyDown={(event) => {
                const key = event.key;
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key))
                  return;
                event.preventDefault();
                const target =
                  key === "Home"
                    ? 0
                    : key === "End"
                      ? years.length - 1
                      : index + (key === "ArrowRight" ? 1 : -1);
                if (years[target]) {
                  (track.current?.children[target] as HTMLElement)?.focus({
                    preventScroll: true,
                  });
                  onChange({ ...filters, year: years[target] });
                }
              }}
            >
              {y}
            </button>
          ))}
        </div>
      )}
      {categories.length !== 1 && (format || season || year) && (
        <p>{t("multiHint")}</p>
      )}
      <div className="spread-actions">
        {categories.length || format || season || year ? (
          <button type="button" onClick={() => onChange({ categories: [] })}>
            {t("clearFilters")}
          </button>
        ) : (
          <p>
            {t("example", {
              example: t("exampleWords", { year: currentYear }),
            })}
          </p>
        )}
        {canApply ? (
          <button type="submit">
            {t("apply")} <ArrowRight weight="bold" aria-hidden />
          </button>
        ) : (
          <button type="button" onClick={onDone}>
            {t("ready")} <ArrowRight weight="bold" aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}
