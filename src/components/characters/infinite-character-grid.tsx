import { PageRetry } from "@/components/ui/page-retry";
import { useInfiniteScroll, type UseInfiniteScrollOptions } from "@/hooks/use-infinite-scroll";
import { usePageTranslation } from "@/lib/i18n";

import type { CharacterCardData } from "./character-card";
import { CharacterGrid, CharacterGridSkeleton } from "./character-grid";

type InfiniteCharacterGridProps = UseInfiniteScrollOptions & {
  pages: Array<{ items: CharacterCardData[] }>;
  onSelect?: (character: CharacterCardData) => void;
};

export function InfiniteCharacterGrid({
  pages,
  onSelect,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  nextPageError,
}: InfiniteCharacterGridProps) {
  const { t } = usePageTranslation();
  const { sentinelRef } = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    nextPageError,
  });

  const allItems = pages.flatMap((page) => page.items);

  return (
    <>
      <CharacterGrid items={allItems} onSelect={onSelect} />
      <div ref={sentinelRef} className="mt-8">
        {nextPageError && !isFetchingNextPage && <PageRetry error={nextPageError} retry={fetchNextPage} />}
        {isFetchingNextPage && <CharacterGridSkeleton />}
        {!hasNextPage && allItems.length > 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t("search:results.end")}
          </p>
        )}
      </div>
    </>
  );
}
