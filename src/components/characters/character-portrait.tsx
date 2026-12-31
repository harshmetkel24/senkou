import type { CharacterCardData } from "./character-card";

export function CharacterPortrait({ character }: { character: CharacterCardData }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <img
        src={character.image}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-lg"
      />
      <img
        src={character.image}
        alt={character.name}
        loading="lazy"
        decoding="async"
        className="relative h-full w-full object-contain"
      />
    </div>
  );
}
