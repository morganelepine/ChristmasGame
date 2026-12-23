import { CARD_TYPE_LABELS, currentCard } from "@/data/cards";
import type { Room } from "@/lib/types";

type Props = { room: Room; showLabel?: boolean };

export function CardPrompt({ room, showLabel = true }: Props) {
    const card = currentCard(room);
    if (!card) return null;
    return (
        <div className="flex flex-col gap-2">
            {showLabel && (
                <p className="text-sm font-semibold tracking-wide text-accent uppercase">
                    {CARD_TYPE_LABELS[card.type]} ~ carte {room.round}/
                    {room.deck.length}
                </p>
            )}
            <h1 className="text-4xl font-bold text-balance">{card.prompt}</h1>
        </div>
    );
}
