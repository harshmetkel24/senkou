import { useQuery } from "@tanstack/react-query";
import { useLoaderData, useNavigate, useRouterState } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { usePageTranslation } from "@/lib/i18n";
import { AlertCircle, RefreshCw, Search as SearchIcon, X } from "@/lib/icons";
import { useSidebar } from "@/components/contexts/SidebarContext";
import { SearchPlusUltraPanel } from "@/components/search/search-plus-ultra";
import {
  decodeSearchCategoriesParam,
  isSearchCategory,
  scopeFilters,
  searchTarget,
  type SearchFilters,
} from "@/lib/constants/search";
import {
  fetchSearchAutocomplete,
  type SearchAutocompleteGroup,
  type SearchAutocompleteItem,
} from "@/lib/search-autocomplete";
import { filterLabel, requestErrorLabel } from "@/lib/search-labels";
import { readSearchWords } from "@/lib/search-words";
import { cn } from "@/lib/utils";
import { Lightning } from "@phosphor-icons/react";
import "@/components/search/search.css";

const SuggestionDetails = lazy(
  () => import("@/components/search/suggestion-details"),
);

export function SearchBar() {
  const location = useRouterState({ select: (state) => state.location });
  const { q, categories, category, format, season, year } =
    location.search as Partial<SearchFilters> & {
      q?: string;
      category?: string;
    };
  const library = location.pathname.slice(1);
  const scopes = isSearchCategory(library)
    ? [library]
    : decodeSearchCategoriesParam(categories ?? category);
  const filters = scopeFilters(
    { categories: scopes, format, season, year },
    scopes,
  );
  return (
    <SearchField
      key={JSON.stringify([location.pathname, q, filters])}
      path={location.pathname}
      initial={filters}
      query={q ?? ""}
    />
  );
}

function SearchField({
  path,
  query,
  initial,
}: {
  path: string;
  query: string;
  initial: SearchFilters;
}) {
  const { t } = usePageTranslation("search");
  const navigate = useNavigate();
  const [text, setText] = useState(query);
  const [filters, setFilters] = useState(initial);
  const [panel, setPanel] = useState<"filters" | "suggestions" | null>(null);
  const [selected, setSelected] = useState<SearchAutocompleteItem>();
  const [active, setActive] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const listId = useId();
  const filtersId = useId();
  const trimmed = text.trim();
  const [debounced, setDebounced] = useState(trimmed);
  const editing = panel === "filters";
  const { currentYear } = useLoaderData({ from: "__root__" });
  const words = readSearchWords(trimmed, currentYear + 1);
  // Filters picked without a name can still be browsed.
  const changed = JSON.stringify(filters) !== JSON.stringify(initial);
  const shouldFocus = useSidebar((state) => state.shouldFocusSearch);
  const setShouldFocus = useSidebar((state) => state.setShouldFocusSearch);

  useEffect(() => {
    if (shouldFocus) {
      input.current?.focus();
      input.current?.select();
      setPanel(trimmed ? "suggestions" : "filters");
      setShouldFocus(false);
    }
  }, [shouldFocus, setShouldFocus, trimmed]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(trimmed), 350);
    return () => window.clearTimeout(timer);
  }, [trimmed]);

  function close() {
    setPanel(null);
    setActive(undefined);
    // The field describes the results on screen, so drop choices nobody applied.
    const showsResults =
      query || initial.format || initial.season || initial.year;
    if (showsResults && query === trimmed) setFilters(initial);
  }

  useEffect(() => {
    if (!panel) return;
    function outside(event: Event) {
      if (!form.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [panel, query, trimmed, initial]);

  // Two characters are enough to identify a title written in kanji or kana.
  const minLength = /[\u3040-\u30ff\u3400-\u9fff]/.test(trimmed) ? 2 : 4;
  const typing = panel === "suggestions";
  const suggest =
    typing &&
    !words?.certain &&
    trimmed.length >= minLength &&
    trimmed === debounced;
  const listOpen = suggest || (typing && !!words);
  const { data, isFetching, isError, error } = useQuery({
    queryKey: ["search", "autocomplete", filters, debounced],
    queryFn: () => fetchSearchAutocomplete(debounced, filters),
    enabled: suggest,
    staleTime: 120_000,
  });
  const groups = data?.groups ?? [];
  const options = groups.flatMap((group) => group.items);
  const optionId = (item: SearchAutocompleteItem) =>
    [listId, item.category, item.id].join("-");
  const wordsId = listId + "-words";
  const optionIds = [
    ...(words ? [wordsId] : []),
    ...(suggest ? options.map(optionId) : []),
  ];
  const highlighted = !listOpen
    ? undefined
    : active && optionIds.includes(active)
      ? active
      : words?.certain
        ? wordsId
        : undefined;
  function pick(item: SearchAutocompleteItem) {
    setSelected(item);
    setPanel(null);
    setActive(undefined);
  }

  function move(event: React.KeyboardEvent<HTMLInputElement>) {
    // Safari reports the Enter that confirms a kanji conversion only as keyCode 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && highlighted) {
      event.preventDefault();
      const item = options.find((option) => optionId(option) === highlighted);
      if (item) pick(item);
      else if (words) go(words.rest, words.filters);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.altKey || !trimmed) {
      event.preventDefault();
      setPanel("filters");
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(".search-spread [aria-pressed=true]")
          ?.focus(),
      );
      return;
    }
    if (!optionIds.length) return;
    event.preventDefault();
    setPanel("suggestions");
    const step = event.key === "ArrowDown" ? 1 : -1;
    const index = highlighted
      ? optionIds.indexOf(highlighted)
      : step > 0
        ? -1
        : 0;
    const next =
      optionIds[(index + step + optionIds.length) % optionIds.length];
    setActive(next);
    requestAnimationFrame(() =>
      document.getElementById(next)?.scrollIntoView({ block: "nearest" }),
    );
  }

  function returnToField() {
    input.current?.focus({ preventScroll: true });
    setPanel(null);
    setActive(undefined);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!trimmed && !changed) {
      returnToField();
      return;
    }
    go(trimmed, filters);
  }

  function go(name: string, next: SearchFilters) {
    setPanel(null);
    setActive(undefined);
    (document.activeElement as HTMLElement)?.blur();
    navigate(searchTarget(name || undefined, next, path));
  }

  const { categories, format, season, year } = filters;
  const summary = filterLabel(t, filters);
  const scope = categories.map((c) => t("scopes." + c)).join(" + ");
  const label = [scope, summary].filter(Boolean).join(" · ");
  const activeCount =
    categories.length + [format, season, year].filter(Boolean).length;
  const showResults = editing && Boolean(trimmed);
  return (
    <>
      <form
        ref={form}
        role="search"
        className="senkou-search"
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          if (panel) {
            returnToField();
            close();
          } else input.current?.blur();
        }}
      >
        <div className="search-capsule">
          <button
            type="button"
            className="spread-trigger"
            aria-label={t("filterButton")}
            aria-description={label || undefined}
            aria-expanded={editing}
            aria-controls={editing ? filtersId : undefined}
            title={[t("filters"), label].filter(Boolean).join(" · ")}
            data-filtered={!!label}
            onClick={() => {
              if (editing) {
                returnToField();
                close();
              } else {
                setActive(undefined);
                setPanel("filters");
              }
            }}
          >
            <svg
              aria-hidden
              viewBox="0 0 28 22"
              width="24"
              height="20"
              fill="currentColor"
            >
              <path d="M1 2h8L4 20H1zM11 2h7l-5 18H6zM20 2h7v18H15z" />
            </svg>
            <span className="filter-summary">
              {summary || (trimmed && scope) || t("filters")}
            </span>
            <span className="filter-compact">
              <span>{t("filters")} </span>
              {activeCount || ""}
            </span>
          </button>
          <input
            ref={input}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={listOpen}
            aria-controls={listOpen ? listId : undefined}
            aria-activedescendant={highlighted}
            aria-label={t("search")}
            aria-description={label || undefined}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={60}
            placeholder={scope ? t("within", { scope }) : t("home:search")}
            value={text}
            onKeyDown={move}
            onFocus={() => {
              if (!editing) setPanel(trimmed ? "suggestions" : "filters");
            }}
            onClick={() => setPanel(trimmed ? "suggestions" : "filters")}
            onChange={(e) => {
              setActive(undefined);
              setText(e.target.value);
              setPanel(e.target.value.trim() ? "suggestions" : "filters");
            }}
          />
          {showResults ? (
            <button
              type="button"
              className="search-go"
              aria-label={t("close")}
              onClick={() => {
                returnToField();
                close();
              }}
            >
              <X />
            </button>
          ) : (
            <button
              type="submit"
              className="search-go"
              aria-label={t("search")}
            >
              <SearchIcon aria-hidden />
            </button>
          )}
        </div>
        {editing && (
          <SearchPlusUltraPanel
            id={filtersId}
            filters={filters}
            onChange={setFilters}
            canApply={!!trimmed || changed}
            onDone={returnToField}
          />
        )}
        {listOpen && (
          <SearchAutocompletePanel
            listId={listId}
            optionId={optionId}
            highlighted={highlighted}
            words={
              words && {
                id: wordsId,
                title: t(words.rest ? "readAsNamed" : "readAs", {
                  rest: words.rest,
                }),
                label: [
                  ...words.filters.categories.map((c) => t("scopes." + c)),
                  filterLabel(t, words.filters),
                ]
                  .filter(Boolean)
                  .join(" · "),
                onSelect: () => go(words.rest, words.filters),
              }
            }
            query={debounced}
            groups={suggest ? groups : []}
            isLoading={suggest && isFetching}
            isError={suggest && isError}
            errorMessage={requestErrorLabel(t, error)}
            showEmpty={suggest && !isFetching && !isError && !groups.length}
            onSelect={pick}
          />
        )}
      </form>
      {selected && (
        <Suspense fallback={null}>
          <SuggestionDetails
            item={selected}
            onClose={() => setSelected(undefined)}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              returnToField();
            }}
          />
        </Suspense>
      )}
    </>
  );
}
interface SearchAutocompletePanelProps {
  listId: string;
  optionId: (item: SearchAutocompleteItem) => string;
  highlighted?: string;
  words?: { id: string; title: string; label: string; onSelect: () => void };
  query: string;
  groups: SearchAutocompleteGroup[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  showEmpty: boolean;
  onSelect: (item: SearchAutocompleteItem) => void;
}

function SearchAutocompletePanel({
  listId,
  optionId,
  highlighted,
  words,
  query,
  groups,
  isLoading,
  isError,
  errorMessage,
  showEmpty,
  onSelect,
}: SearchAutocompletePanelProps) {
  const { t } = usePageTranslation("search");
  function subtitle(item: SearchAutocompleteItem) {
    if (item.category === "characters")
      return item.data.nativeName ?? item.data.appearances[0]?.title;
    const { format, episodes, episodeUnit } = item.data;
    return [
      format && t("formats." + format),
      item.category === "anime" && item.data.seasonYear,
      episodes &&
        t("common:units." + (episodeUnit ?? "ep"), { count: episodes }),
    ]
      .filter(Boolean)
      .join(" · ");
  }
  const columnsClass =
    groups.length >= 3
      ? "lg:grid-cols-3"
      : groups.length === 2
        ? "lg:grid-cols-2"
        : "lg:grid-cols-1";

  return (
    <div
      id={listId}
      role="listbox"
      aria-label={t("suggestions")}
      className="search-suggestions absolute inset-x-0 top-full z-30 mt-3"
      onMouseDown={(event) => event.preventDefault()}
    >
      <div className="space-y-4 rounded-3xl max-h-[min(60dvh,450px)] overflow-auto overscroll-contain border border-border bg-card p-3 text-[var(--slate-12)] shadow-2xl">
        {words ? (
          <button
            type="button"
            role="option"
            id={words.id}
            aria-selected={highlighted === words.id}
            className="search-words"
            onClick={words.onSelect}
          >
            <Lightning weight="fill" aria-hidden />
            <span>
              <strong>{words.label}</strong>
              <span>{words.title}</span>
            </span>
            <kbd aria-hidden>↵</kbd>
          </button>
        ) : null}

        {isLoading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-background/70 px-3 py-2 text-xs font-semibold text-muted-foreground">
            <RefreshCw className="h-4 w-4 motion-safe:animate-spin" />
            {t("loading")}
          </div>
        ) : null}

        {isError ? (
          <div className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <p role="alert" className="text-sm text-[var(--slate-12)]">
              {errorMessage}
            </p>
          </div>
        ) : null}

        {groups.length ? (
          <div className={cn("grid grid-cols-1 gap-4", columnsClass)}>
            {groups.map((group) => (
              <div key={group.category} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
                  {t("scopes." + group.category)}
                </p>
                <div className="flex flex-col gap-2">
                  {group.items.map((item) => (
                    <button
                      key={`${group.category}-${item.id}`}
                      type="button"
                      role="option"
                      id={optionId(item)}
                      aria-selected={highlighted === optionId(item)}
                      className="aria-selected:border-primary aria-selected:bg-primary/15 aria-selected:ring-1 aria-selected:ring-primary flex items-center gap-3 rounded-2xl border border-border/60 bg-background/70 px-3 py-2 text-left transition hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      onClick={() => onSelect(item)}
                    >
                      <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-2xl bg-muted">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="h-full w-full bg-muted" />
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm font-semibold line-clamp-2 wrap-anywhere">
                          {item.title}
                        </span>
                        <span className="text-xs text-muted-foreground line-clamp-1">
                          {subtitle(item)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {showEmpty ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-background/70 px-4 py-6 text-center">
            <SearchIcon className="h-5 w-5 text-muted-foreground" />
            <p className="text-sm font-semibold text-foreground">
              {t("empty", { query })}
            </p>
            <p className="text-xs text-muted-foreground">{t("emptyHint")}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
