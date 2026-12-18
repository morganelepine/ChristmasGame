"use client";

import { Button } from "@/components/Button";
import { countOf } from "@/lib/format";
import type { PlayedCards } from "@/hooks/usePlayedCards";
import { cardsOf, type CardType } from "@/data/cards";
import { drawCardDeck } from "@/lib/room";

const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
    });

// deck/onChange: saved at once in the lobby, kept on the phone in the host setup form.
type Props = {
    game: CardType;
    deck: string[];
    onChange: (cardIds: string[]) => void;
    played: PlayedCards;
    busy: boolean;
};

export function CardPicker({ game, deck, onChange, played, busy }: Props) {
    const cards = cardsOf(game);
    const drawSizes = [5, 10, 15, 20].filter((size) => size < cards.length);
    const selected = new Set(deck);
    const ids = cards.map((card) => card.id);
    // Cards of the other games may have been played too: they don't count here.
    const playedIds = new Set(ids.filter((id) => played[id]));
    const unplayed = ids.filter((id) => !playedIds.has(id));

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
                Cartes : {countOf(deck.length, "sélectionnée")}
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
                        onClick={() => onChange(ids)}
                    >
                        Toutes
                    </Button>
                    {drawSizes.map((size) => (
                        <Button
                            key={size}
                            variant="secondary"
                            size="sm"
                            pending={busy}
                            onClick={() =>
                                onChange(drawCardDeck(game, size, playedIds))
                            }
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
                    <p className="text-sm text-ink-muted">
                        Le tirage au hasard privilégie les cartes jamais jouées
                        sur ce téléphone.
                    </p>
                )}
                <ul className="flex flex-col gap-1">
                    {cards.map((card) => (
                        <li key={card.id}>
                            <label className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-cream">
                                <input
                                    type="checkbox"
                                    className="size-5 shrink-0 accent-red"
                                    checked={selected.has(card.id)}
                                    aria-disabled={busy || undefined}
                                    onChange={() => toggle(card.id)}
                                />
                                <span className="flex-1">{card.prompt}</span>
                                {played[card.id] && (
                                    <span className="shrink-0 text-sm text-ink-muted">
                                        jouée le {formatDate(played[card.id])}
                                    </span>
                                )}
                            </label>
                        </li>
                    ))}
                </ul>
            </div>
        </details>
    );
}
