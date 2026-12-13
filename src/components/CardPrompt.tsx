import { CARD_TYPE_LABELS, CARDS } from "@/data/cards";
import type { Room } from "@/lib/types";

const SIZES = {
  tv: { label: "text-2xl", prompt: "text-6xl" },
  phone: { label: "text-sm", prompt: "text-2xl" },
} as const;

export function currentCard(room: Room) {
  return CARDS.find((card) => card.id === room.deck[room.round - 1]);
}

export function CardPrompt({ room, size }: { room: Room; size: keyof typeof SIZES }) {
  const card = currentCard(room);
  if (!card) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className={`font-semibold tracking-wide text-gold-300 uppercase ${SIZES[size].label}`}>
        {CARD_TYPE_LABELS[card.type]} · carte {room.round}/{room.deck.length}
      </p>
      <h2 className={`font-bold text-balance ${SIZES[size].prompt}`}>{card.prompt}</h2>
    </div>
  );
}
