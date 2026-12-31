import { CharacterDetailPanel } from "@/components/characters/character-detail-panel";
import { MediaDetailPanel } from "@/components/media/media-detail-panel";
import { useWatchlistAdd } from "@/hooks/use-watchlist-add";
import type { SearchAutocompleteItem } from "@/lib/search-autocomplete";

export default function SuggestionDetails({
  item,
  onClose,
  onCloseAutoFocus,
}: {
  item: SearchAutocompleteItem;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const actions = useWatchlistAdd({
    kind: item.category === "manga" ? "MANGA" : "ANIME",
    activeMediaId: item.id,
  });
  if (item.category === "characters") {
    return (
      <CharacterDetailPanel
        open
        character={item.data}
        onClose={onClose}
        onCloseAutoFocus={onCloseAutoFocus}
      />
    );
  }
  return (
    <MediaDetailPanel
      open
      media={item.data}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      {...actions}
    />
  );
}
