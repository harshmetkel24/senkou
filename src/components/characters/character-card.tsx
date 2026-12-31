import { Heart, Sparkles } from "@/lib/icons";

import type { CharacterListItem } from "@/data/queries/characters";
import { usePageTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type CharacterCardData = CharacterListItem;

type CharacterCardProps = {
  character: CharacterCardData;
  onSelect?: (character: CharacterCardData) => void;
};

export function CharacterCard({ character, onSelect }: CharacterCardProps) {
  const { t, language } = usePageTranslation();
  return (
    <button
      type="button"
      onClick={() => onSelect?.(character)}
      className={cn(
        "group flex min-w-0 flex-col wrap-anywhere rounded-3xl border border-border/80 bg-gradient-to-b from-card/80 to-background/30 p-5 text-left [content-visibility:auto] [contain-intrinsic-size:auto_300px] transition hover:border-primary/60 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary"
      )}
      aria-label={t("character.open", { name: character.name })}
    >
      <div className="flex gap-3">
        <div className="relative h-36 w-24 sm:w-28 overflow-hidden rounded-2xl border border-border/60 bg-background/40">
          <img
            src={character.image}
            alt={character.name}
            width={600}
            height={800}
            loading="lazy" decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            {character.nativeName && (
              <p className="text-xs tracking-widest text-muted-foreground">
                {character.nativeName}
              </p>
            )}
            <h3 className="mt-1 text-xl font-semibold leading-tight text-foreground">
              {character.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {character.favorites ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border/70 px-2 py-1">
                <Heart className="h-4 w-4 text-rose-400" />
                {Intl.NumberFormat(language, {
                  notation: "compact",
                }).format(character.favorites)}
              </span>
            ) : null}
            {character.age ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-border/70 px-2 py-1">
                <Sparkles className="h-4 w-4 text-amber-400" />
                {t("character.age", { age: character.age })}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">
        {character.description || t("character.noBiography")}
      </p>

      {character.appearances.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {character.appearances.slice(0, 3).map((appearance) => (
            <span
              key={appearance.id}
              className="rounded-full border border-border/80 bg-background/60 px-3 py-1 text-xs uppercase tracking-wide text-muted-foreground transition group-hover:border-primary/70 group-hover:text-primary"
            >
              {appearance.title}
            </span>
          ))}
        </div>
      ) : null}
    </button>
  );
}
