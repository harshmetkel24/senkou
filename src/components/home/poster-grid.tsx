import { PageRetry } from "@/components/ui/page-retry";
import { Star } from "@phosphor-icons/react";
import { usePageTranslation } from "@/lib/i18n";
import type { AnimeListPage, AnimeListItem } from "@/data/queries/anime";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { Button } from "@/components/ui/button";

export function PosterGrid({
  pages,
  onSelect,
  ...pagination
}: {
  pages: AnimeListPage[];
  onSelect: (item: AnimeListItem) => void;
} & Parameters<typeof useInfiniteScroll>[0]) {
  const { sentinelRef } = useInfiniteScroll(pagination);
  const { t } = usePageTranslation("home");
  return (
    <>
      <div className="poster-grid">
        {pages
          .flatMap((page) => page.items)
          .map((item) => (
            <Button
              key={item.id}
              variant="icon"
              onClick={() => onSelect(item)}
              aria-label={t("openTitle", { title: item.title })}
            >
              <span className="poster-art">
                <img loading="lazy" src={item.coverImage} alt="" />
                {item.averageScore && (
                  <span>
                    <Star weight="fill" aria-hidden />
                    {item.averageScore}%
                  </span>
                )}
              </span>
              <strong>{item.title}</strong>
              <span className="poster-meta">
                {[
                  item.format && t(`format.${item.format}`, item.format),
                  item.seasonYear,
                  item.genres[0] && t("common:genres." + item.genres[0], item.genres[0]),
                ]
                  .filter(Boolean)
                  .join("  ·  ")}
              </span>
            </Button>
          ))}
      </div>
      <div ref={sentinelRef} className="mt-8" role="status">
        {pagination.nextPageError && !pagination.isFetchingNextPage && (
          <PageRetry error={pagination.nextPageError} retry={pagination.fetchNextPage} />
        )}
        {pagination.isFetchingNextPage && (
          <div className="poster-grid motion-safe:animate-pulse">
            {Array.from({ length: 5 }, (_, i) => (
              <div className="poster-art" key={i} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
