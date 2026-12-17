"use client";

import { Button } from "@/components/Button";
import type { PlayedCards } from "@/hooks/usePlayedCards";
import { CARD_TYPE_LABELS, CARDS, type CardType } from "@/data/cards";
import { drawDeck } from "@/lib/room";

const DRAW_SIZES = [5, 10, 15, 20].filter((size) => size < CARDS.length);

const TYPES = Object.keys(CARD_TYPE_LABELS) as CardType[];

const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
    });

// deck/onChange: saved at once in the lobby, kept on the phone in the host setup form.
type Props = {
    deck: string[];
    onChange: (cardIds: string[]) => void;
    played: PlayedCards;
    busy: boolean;
};

export function CardPicker({ deck, onChange, played, busy }: Props) {
    const selected = new Set(deck);
    const playedIds = new Set(Object.keys(played));
    const unplayed = CARDS.filter((card) => !playedIds.has(card.id)).map(
        (card) => card.id,
    );

    // Checkboxes stay enabled (and focused) while saving: clicks are just ignored.
    const toggle = (cardId: string) =>
        busy ||
        onChange(
            selected.has(cardId)
                ? deck.filter((id) => id !== cardId)
                : [...deck, cardId],
        );

    return (
        <details className="surface rounded-2xl p-4">
            <summary className="min-h-11 cursor-pointer content-center text-lg font-semibold">
                Cartes : {deck.length} sélectionnée
                {deck.length > 1 ? "s" : ""}
            </summary>
            <div className="mt-3 flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        pending={busy}
                        onClick={() => onChange([])}
                    >
                        Aucune
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        pending={busy}
                        onClick={() => onChange(CARDS.map((card) => card.id))}
                    >
                        Toutes
                    </Button>
                    {DRAW_SIZES.map((size) => (
                        <Button
                            key={size}
                            variant="secondary"
                            size="sm"
                            pending={busy}
                            onClick={() => onChange(drawDeck(size, playedIds))}
                        >
                            {size} au hasard
                        </Button>
                    ))}
                    {playedIds.size > 0 && unplayed.length > 0 && (
                        <Button
                            variant="secondary"
                            size="sm"
                            pending={busy}
                            onClick={() => onChange(unplayed)}
                        >
                            Non jouées ({unplayed.length})
                        </Button>
                    )}
                </div>
                {playedIds.size > 0 && (
                    <p className="text-sm text-snow-300">
                        Le tirage au hasard privilégie les cartes jamais jouées
                        sur ce téléphone.
                    </p>
                )}
                {TYPES.map((type) => (
                    <section key={type} className="flex flex-col gap-1">
                        <h3 className="font-semibold text-gold-300">
                            {CARD_TYPE_LABELS[type]}
                        </h3>
                        <ul className="flex flex-col gap-1">
                            {CARDS.filter((card) => card.type === type).map(
                                (card) => (
                                    <li key={card.id}>
                                        <label className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-pine-700">
                                            <input
                                                type="checkbox"
                                                className="size-5 shrink-0 accent-gold-300"
                                                checked={selected.has(card.id)}
                                                aria-disabled={
                                                    busy || undefined
                                                }
                                                onChange={() => toggle(card.id)}
                                            />
                                            <span className="flex-1">
                                                {card.prompt}
                                            </span>
                                            {played[card.id] && (
                                                <span className="shrink-0 text-sm text-snow-300">
                                                    jouée le{" "}
                                                    {formatDate(
                                                        played[card.id],
                                                    )}
                                                </span>
                                            )}
                                        </label>
                                    </li>
                                ),
                            )}
                        </ul>
                    </section>
                ))}
            </div>
        </details>
    );
}
