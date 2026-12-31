import { AlertCircle, RefreshCw, Search as SearchIcon } from "@/lib/icons";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { SearchFilters } from "@/lib/constants/search";
import { usePageTranslation } from "@/lib/i18n";
import { filterLabel, requestErrorLabel } from "@/lib/search-labels";

interface SearchResultsPanelProps<T> {
  query?: string;
  filters?: Omit<SearchFilters, "categories">;
  count: number;
  hasMore: boolean;
  isSearching: boolean;
  error: Error | null;
  /** Shown until the first page arrives. */
  skeleton: ReactNode;
  isPending: boolean;
  onRetry: () => void;
  onClear: () => void;
  children: ReactNode;
  suggestions?: {
    items: T[];
    getLabel: (item: T) => string;
    onSelect: (item: T) => void;
  };
}

export function SearchResultsPanel<T>({
  query,
  filters = {},
  count,
  hasMore,
  isSearching,
  error,
  skeleton,
  isPending,
  onRetry,
  onClear,
  children,
  suggestions,
}: SearchResultsPanelProps<T>) {
  const { t } = usePageTranslation("search");
  const label = filterLabel(t, filters);
  const showResults = !error && count > 0;
  const summary = [
    query ? label : t("results.popular"),
    t("results.showing", { count }),
    hasMore && t("results.more"),
  ];
  const clear = t(query ? "results.clearQuery" : "clearFilters");

  return (
    <section className="space-y-6 rounded-3xl border border-border/60 bg-card/80 p-4 shadow-(--shadow-immersive) sm:p-6 md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
            {t(query ? "results.searchLabel" : "results.browseLabel")}
          </p>
          <h1 className="mt-2 text-3xl font-bold wrap-anywhere">
            {query ? t("results.matches", { query }) : label}
          </h1>
          {showResults && (
            <p className="mt-2 text-sm text-muted-foreground">
              {summary.filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isSearching ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 text-xs uppercase tracking-widest text-muted-foreground">
              <RefreshCw className="h-4 w-4 motion-safe:animate-spin" />
              {t("results.updating")}
            </span>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            className="h-11 rounded-2xl border border-border/60"
            onClick={onClear}
          >
            {clear}
          </Button>
        </div>
      </div>

      {isPending ? skeleton : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-3xl border border-destructive/40 bg-destructive/5 p-6 md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
            <div>
              <h2 className="text-lg font-semibold">{t("results.failed")}</h2>
              <p className="text-sm text-muted-foreground">
                {requestErrorLabel(t, error)}
              </p>
            </div>
          </div>
          <Button type="button" className="h-11" onClick={onRetry}>
            {t("results.retry")}
          </Button>
        </div>
      ) : null}

      {!isPending && !error && !count ? (
        <div className="rounded-3xl border border-border/60 bg-background/40 p-8 text-center">
          <SearchIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-4 text-2xl font-semibold">{t("results.empty")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(query ? "results.emptyNamed" : "results.emptyBrowse")}
          </p>
        </div>
      ) : null}

      {showResults ? children : null}

      {suggestions?.items.length ? (
        <div className="rounded-3xl border border-border/50 bg-background/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t("results.related")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.items.map((item, index) => (
              <Button
                key={`${suggestions.getLabel(item)}-${index}`}
                variant="outline"
                size="sm"
                className="h-auto min-h-9 max-w-full rounded-full border-border/70 whitespace-normal wrap-anywhere"
                onClick={() => suggestions.onSelect(item)}
              >
                {suggestions.getLabel(item)}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
