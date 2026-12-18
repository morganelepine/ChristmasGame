"use client";

import { useEffect, useId } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import {
    endGame,
    goToNextCard,
    hasNextCard,
    restartGame,
    transferHost,
    closeAnswers,
    setDeck,
    setTimer,
    showScores,
    startNextRound,
    updateReview,
} from "@/lib/room";
import type { Answer, Player, Room } from "@/lib/types";
import { CardPicker } from "./CardPicker";
import { ReviewPanel } from "./ReviewPanel";

export const TIMER_OPTIONS = [20, 30, 45, 60, 90].map((seconds) => ({
    value: seconds,
    label: `${seconds} secondes`,
}));

type Props = { room: Room; players: Player[]; answers: Answer[] };

export function HostControls({ room, players, answers }: Props) {
    const { run, busy, error } = useAction();
    const titleId = useId();
    const { played, markPlayed } = usePlayedCards();
    const currentCardId =
        room.status === "answering" ? room.deck[room.round - 1] : undefined;

    useEffect(() => {
        if (currentCardId) markPlayed(currentCardId);
    }, [currentCardId, markPlayed]);
    const otherPlayers = players.filter(
        (player) => player.id !== room.host_player_id,
    );
    const giveHost = (player: Player) => {
        if (window.confirm(`Donner le rôle d'hôte·sse à ${player.name} ?`))
            void run(() => transferHost(room, player.id));
    };
    const confirmEnd = () => {
        if (window.confirm("Terminer la partie et afficher le classement ?"))
            void run(() => endGame(room, players, answers));
    };

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-col gap-3 border-t border-ink/15 pt-5"
        >
            <h2 id={titleId} className="text-lg font-semibold text-accent">
                Vous êtes l&apos;hôte·sse
            </h2>

            {room.status === "lobby" && (
                <>
                    <CardPicker
                        deck={room.deck}
                        onChange={(cardIds) =>
                            void run(() => setDeck(room, cardIds))
                        }
                        played={played}
                        busy={busy}
                    />
                    <SelectField
                        label="Temps par carte"
                        value={room.timer_seconds}
                        options={TIMER_OPTIONS}
                        pending={busy}
                        onChange={(seconds) =>
                            void run(() => setTimer(room, seconds))
                        }
                    />
                    <Button
                        disabled={
                            players.length === 0 || room.deck.length === 0
                        }
                        pending={busy}
                        onClick={() => void run(() => startNextRound(room))}
                    >
                        Lancer la partie
                    </Button>
                </>
            )}

            {room.status === "answering" && (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() => void run(() => closeAnswers(room))}
                >
                    Révéler les réponses maintenant
                </Button>
            )}

            {room.status === "grouping" && (
                <>
                    <ReviewPanel
                        review={room}
                        onChange={(review) => updateReview(room, review)}
                        answers={answers}
                        run={run}
                        busy={busy}
                    />
                    <Button
                        pending={busy}
                        onClick={() => void run(() => showScores(room))}
                    >
                        Afficher les scores
                    </Button>
                </>
            )}

            {room.status === "reveal" && (
                <>
                    <Button
                        pending={busy}
                        onClick={() =>
                            void run(() => goToNextCard(room, players, answers))
                        }
                    >
                        {hasNextCard(room)
                            ? "Carte suivante"
                            : "Voir le classement final"}
                    </Button>
                </>
            )}

            {room.status === "ended" && (
                <Button
                    pending={busy}
                    onClick={() =>
                        void run(() =>
                            restartGame(room, new Set(Object.keys(played))),
                        )
                    }
                >
                    Rejouer
                </Button>
            )}

            {room.status !== "lobby" && room.status !== "ended" && (
                <Button variant="secondary" pending={busy} onClick={confirmEnd}>
                    Terminer la partie
                </Button>
            )}

            {otherPlayers.length > 0 && (
                <details className="surface rounded-2xl p-4">
                    <summary className="min-h-11 cursor-pointer content-center font-semibold">
                        Donner le rôle d&apos;hôte·sse
                    </summary>
                    <ul className="mt-3 flex flex-wrap gap-2">
                        {otherPlayers.map((player) => (
                            <li key={player.id}>
                                <Button
                                    variant="secondary"
                                    pending={busy}
                                    onClick={() => giveHost(player)}
                                >
                                    {player.name}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            <ErrorMessage message={error} />
        </section>
    );
}
