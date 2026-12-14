import { CARD_TYPE_LABELS, CARDS } from "@/data/cards";
import type { Room } from "@/lib/types";

const SIZES = {
    tv: { label: "text-2xl", prompt: "text-8xl" },
    tvCompact: { label: "text-xl", prompt: "text-5xl" },
    phone: { label: "text-sm", prompt: "text-4xl" },
} as const;

export function currentCard(room: Room) {
    return CARDS.find((card) => card.id === room.deck[room.round - 1]);
}

type Props = { room: Room; size: keyof typeof SIZES; showLabel?: boolean };

export function CardPrompt({ room, size, showLabel = true }: Props) {
    const card = currentCard(room);
    if (!card) return null;
    return (
        <div className="flex flex-col gap-2">
            {showLabel && (
                <p
                    className={`font-semibold tracking-wide text-gold-300 uppercase ${SIZES[size].label}`}
                >
                    {/* The TV keeps the code visible so people can (re)join mid-game. */}
                    {size !== "phone" && `Partie ${room.code} ~ `}
                    {CARD_TYPE_LABELS[card.type]} ~ carte {room.round}/
                    {room.deck.length}
                </p>
            )}
            <h1 className={`font-bold text-balance ${SIZES[size].prompt}`}>
                {card.prompt}
            </h1>
        </div>
    );
}
