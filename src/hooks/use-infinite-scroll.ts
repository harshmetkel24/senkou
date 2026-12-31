import { useEffect } from "react";

import { useIntersectionObserver } from "./use-intersection-observer";

export type UseInfiniteScrollOptions = {
  fetchNextPage: () => void;
  hasNextPage: boolean;
  nextPageError: Error | null;
  isFetchingNextPage: boolean;
};

export function useInfiniteScroll({
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  nextPageError,
}: UseInfiniteScrollOptions) {
  const { ref: sentinelRef, isIntersecting } = useIntersectionObserver({
    rootMargin: "200px",
  });

  useEffect(() => {
    if (isIntersecting && hasNextPage && !isFetchingNextPage && !nextPageError) {
      fetchNextPage();
    }
  }, [isIntersecting, hasNextPage, isFetchingNextPage, nextPageError, fetchNextPage]);

  return { sentinelRef };
}
