import { CharacterPortrait } from "./character-portrait";
import { useDetailFocus } from "@/hooks/use-detail-focus";
import * as Dialog from "@radix-ui/react-dialog";
import { Image } from "@unpic/react";
import { Heart, ImageOff, Sparkles, User, X } from "@/lib/icons";

import { usePageTranslation } from "@/lib/i18n";
import type { CharacterCardData } from "./character-card";

type CharacterDetailPanelProps = {
  character?: CharacterCardData;
  open: boolean;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
};

export function CharacterDetailPanel({
  character,
  open,
  onClose,
  onCloseAutoFocus,
}: CharacterDetailPanelProps) {
  const { t, language } = usePageTranslation();
  const focus = useDetailFocus(onCloseAutoFocus);
  if (!character) return null;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content {...focus} aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 grid max-h-[92dvh] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 grid-cols-1 grid-rows-[min(30dvh,15rem)_minmax(0,1fr)] overflow-hidden rounded-3xl border border-border bg-background text-[var(--slate-12)] shadow-(--shadow-immersive) md:grid-cols-[min(32%,320px)_minmax(0,1fr)] md:grid-rows-1">
        <div className="relative min-h-0 overflow-hidden bg-black/30">
          <CharacterPortrait character={character} />
          <button
            type="button"
            className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:bg-black/90"
            onClick={onClose}
            aria-label={t("details.close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain wrap-anywhere px-6 py-6 md:px-8 md:py-8">
          <div>
            {character.nativeName && (
              <p className="text-sm tracking-widest text-muted-foreground">
                {character.nativeName}
              </p>
            )}
            <Dialog.Title className="mt-2 text-3xl font-black leading-tight text-foreground md:text-4xl">
              {character.name}
            </Dialog.Title>
          </div>

          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
            {character.favorites ? (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-border/70 bg-background/40 px-3 py-1">
                <Heart className="h-4 w-4 text-rose-400" />
                {t("character.favorites", {
                  value: Intl.NumberFormat(language, {
                    notation: "compact",
                  }).format(character.favorites),
                })}
              </span>
            ) : null}
            {character.gender ? (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-border/70 bg-background/40 px-3 py-1">
                <User className="h-4 w-4 text-sky-300" />
                {character.gender}
              </span>
            ) : null}
            {character.age ? (
              <span className="inline-flex items-center gap-2 rounded-2xl border border-border/70 bg-background/40 px-3 py-1">
                <Sparkles className="h-4 w-4 text-amber-300" />
                {t("character.age", { age: character.age })}
              </span>
            ) : null}
          </div>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
              {t("character.biography")}
            </h3>
            <p className="text-base leading-7 wrap-anywhere whitespace-pre-line">
              {character.description || t("character.noBiography")}
            </p>
          </section>

          {character.appearances.length ? (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.35em] text-muted-foreground">
                {t("character.notable")}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {character.appearances.map((media) => (
                  <div
                    key={media.id}
                    className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/40 p-3"
                  >
                    <div className="h-14 w-14 overflow-hidden rounded-xl border border-border/60 bg-muted/20">
                      {media.coverImage ? (
                        <Image
                          src={media.coverImage}
                          alt={media.title}
                          width={400}
                          height={600}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageOff className="h-full w-full p-3 text-muted-foreground/50" />
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
                        {media.format && t("search:formats." + media.format)}
                      </p>
                      <p className="text-sm font-semibold leading-snug">
                        {media.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
