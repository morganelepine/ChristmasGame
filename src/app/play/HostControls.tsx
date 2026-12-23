"use client";

import { useEffect, useId } from "react";
import { Button } from "@/components/Button";
import { CardCountField } from "@/components/CardCountField";
import { EndGameButton } from "@/components/EndGameButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import {
    endGame,
    goToNextCard,
    hasNextCard,
    transferHost,
    closeAnswers,
    drawCardDeck,
    setDeck,
    setTimer,
    showScores,
    startNextRound,
    updateReview,
} from "@/lib/room";
import { cardsOf } from "@/data/cards";
import type { Answer, Player, Room } from "@/lib/types";
import { GiveHostRole } from "@/components/HostCandidates";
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
                    <CardCountField
                        total={cardsOf(room.game).length}
                        value={room.deck.length}
                        pending={busy}
                        onChange={(count) =>
                            void run(() =>
                                setDeck(
                                    room,
                                    drawCardDeck(
                                        room.game,
                                        count,
                                        new Set(Object.keys(played)),
                                    ),
                                ),
                            )
                        }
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

            {room.status !== "lobby" && room.status !== "ended" && (
                <EndGameButton
                    busy={busy}
                    onEnd={() =>
                        void run(() => endGame(room, players, answers))
                    }
                />
            )}

            <GiveHostRole
                players={otherPlayers}
                busy={busy}
                onGive={(playerId) =>
                    void run(() => transferHost(room, playerId))
                }
            />

            <ErrorMessage message={error} />
        </section>
    );
}
