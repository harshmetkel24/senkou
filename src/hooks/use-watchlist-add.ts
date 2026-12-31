import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import type { MediaDetailData } from "@/components/media/media-detail-panel";
import { toast } from "@/components/ui/sonner";
import { usePageTranslation } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import {
  addToWatchlistFn,
  getWatchlistFn,
  removeFromWatchlistFn,
} from "@/lib/server/watchlist";
import type { WatchListEntryKind } from "@/types";

type UseWatchlistAddOptions = {
  kind: WatchListEntryKind;
  activeMediaId?: number;
};

type WatchlistRows = Awaited<ReturnType<typeof getWatchlistFn>>;

type RemoveWatchlistPayload = {
  entryId: number;
  title: string;
};

export function useWatchlistAdd({
  kind,
  activeMediaId,
}: UseWatchlistAddOptions) {
  const navigate = useNavigate();
  const { t } = usePageTranslation("watchlist");
  const { user } = useAuth();
  const addToWatchlist = useServerFn(addToWatchlistFn);
  const removeFromWatchlist = useServerFn(removeFromWatchlistFn);
  type AddWatchlistResult = Awaited<ReturnType<typeof addToWatchlist>>;
  type RemoveWatchlistResult = Awaited<ReturnType<typeof removeFromWatchlist>>;
  const queryClient = useQueryClient();

  const watchlistQuery = useQuery<WatchlistRows>({
    queryKey: ["watchlist", "self"],
    queryFn: () => getWatchlistFn(),
    enabled: Boolean(user),
    staleTime: 1000 * 60 * 2,
    placeholderData: keepPreviousData,
  });

  const findExistingEntry = (mediaId: number) =>
    (watchlistQuery.data ?? []).find(
      (row) =>
        row.entity.anilistId === mediaId && row.entity.kind === kind
    );

  const activeEntry =
    activeMediaId !== undefined ? findExistingEntry(activeMediaId) : undefined;

  const mutation = useMutation<AddWatchlistResult, Error, MediaDetailData>({
    mutationFn: async (media) => {
      return await addToWatchlist({
        data: {
          anilistId: media.id,
          kind,
          title: media.title,
          format: media.format ?? undefined,
          coverImage: media.coverImage,
          bannerImage: media.bannerImage,
          status: "PLANNING",
          progress: 0,
          visibility: "PRIVATE",
        },
      });
    },
    onSuccess: (result, media) => {
      if (result?.entry && result?.entity) {
        queryClient.setQueryData<WatchlistRows>(
          ["watchlist", "self"],
          (previous) => {
            const nextRow = { entry: result.entry, entity: result.entity };
            if (!previous) return [nextRow];
            const existingIndex = previous.findIndex(
              (row) => row.entry.id === result.entry.id
            );
            if (existingIndex !== -1) {
              const updated = [...previous];
              updated[existingIndex] = nextRow;
              return updated;
            }
            return [nextRow, ...previous];
          }
        );
      }
      queryClient.invalidateQueries({ queryKey: ["watchlist", "self"] });
      toast.success(
        t(result?.alreadyExists ? "exists" : "added"),
        { description: media.title }
      );
    },
    onError: (error) => {
      const description =
        error instanceof Error
          ? error.message
          : t("updateFailedHint");
      toast.error(t("updateFailed"), { description });
    },
  });

  const removeMutation = useMutation<
    RemoveWatchlistResult,
    Error,
    RemoveWatchlistPayload
  >({
    mutationFn: ({ entryId }) =>
      removeFromWatchlist({
        data: { entryId },
      }),
    onSuccess: (_, variables) => {
      queryClient.setQueryData<WatchlistRows>(
        ["watchlist", "self"],
        (previous) =>
          previous?.filter((row) => row.entry.id !== variables.entryId) ??
          previous
      );
      queryClient.invalidateQueries({ queryKey: ["watchlist", "self"] });
      toast.success(t("removed"), {
        description: variables.title,
      });
    },
    onError: (error) => {
      const description =
        error instanceof Error
          ? error.message
          : t("updateFailedHint");
      toast.error(t("updateFailed"), { description });
    },
  });

  const handleAddToWatchlist = (media: MediaDetailData) => {
    if (mutation.isPending || removeMutation.isPending) return;

    if (!user) {
      void navigate({ to: "/login" });
      return;
    }

    const existingEntry = findExistingEntry(media.id);

    if (existingEntry) {
      removeMutation.mutate({
        entryId: existingEntry.entry.id,
        title: media.title,
      });
      return;
    }

    mutation.mutate(media);
  };

  const addIsLoading = mutation.isPending || removeMutation.isPending;

  const addLabel = mutation.isPending
    ? t("saving")
    : removeMutation.isPending
    ? t("removing")
    : user
    ? activeEntry
      ? t("remove")
      : t("add")
    : t("signInToAdd");

  const addHelperText = user
    ? activeEntry
      ? t("savedHint")
      : t("saveHint")
    : undefined;

  return {
    onAddToWatchlist: handleAddToWatchlist,
    addIsLoading,
    isInWatchlist: Boolean(activeEntry),
    addLabel,
    addHelperText,
  };
}
