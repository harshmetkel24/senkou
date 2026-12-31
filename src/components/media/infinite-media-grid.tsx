import { PageRetry } from "@/components/ui/page-retry";
import { useInfiniteScroll, type UseInfiniteScrollOptions } from "@/hooks/use-infinite-scroll";
import { usePageTranslation } from "@/lib/i18n";

import type { MediaCardData } from "./media-card";
import { MediaGrid, MediaGridSkeleton } from "./media-grid";

type InfiniteMediaGridProps = UseInfiniteScrollOptions & {
  pages: Array<{ items: MediaCardData[] }>;
  onSelect?: (media: MediaCardData) => void;
};

export function InfiniteMediaGrid({
  pages,
  onSelect,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  nextPageError,
}: InfiniteMediaGridProps) {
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
      <MediaGrid items={allItems} onSelect={onSelect} />
      <div ref={sentinelRef} className="mt-8">
        {nextPageError && !isFetchingNextPage && <PageRetry error={nextPageError} retry={fetchNextPage} />}
        {isFetchingNextPage && <MediaGridSkeleton />}
        {!hasNextPage && allItems.length > 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t("search:results.end")}
          </p>
        )}
      </div>
    </>
  );
}
