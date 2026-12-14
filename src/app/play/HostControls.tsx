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
    closeAnswers,
    setTimer,
    showScores,
    startNextRound,
} from "@/lib/room";
import type { Answer, Player, Room } from "@/lib/types";
import { CardPicker } from "./CardPicker";
import { ReviewPanel } from "./ReviewPanel";

const TIMER_OPTIONS = [20, 30, 45, 60, 90].map((seconds) => ({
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
    const confirmEnd = () => {
        if (window.confirm("Terminer la partie et afficher le classement ?"))
            void run(() => endGame(room, players, answers));
    };

    return (
        <section
            aria-labelledby={titleId}
            className="flex flex-col gap-3 border-t border-snow-300/20 pt-5"
        >
            <h2 id={titleId} className="text-lg font-semibold text-gold-300">
                Vous êtes l&apos;hôte
            </h2>

            {room.status === "lobby" && (
                <>
                    <CardPicker
                        room={room}
                        played={played}
                        run={run}
                        busy={busy}
                    />
                    <SelectField
                        label="Temps par carte"
                        value={room.timer_seconds}
                        options={TIMER_OPTIONS}
                        disabled={busy}
                        onChange={(seconds) =>
                            void run(() => setTimer(room, seconds))
                        }
                    />
                    <Button
                        disabled={
                            busy ||
                            players.length === 0 ||
                            room.deck.length === 0
                        }
                        onClick={() => void run(() => startNextRound(room))}
                    >
                        Lancer la partie
                    </Button>
                </>
            )}

            {room.status === "answering" && (
                <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => void run(() => closeAnswers(room))}
                >
                    Révéler les réponses maintenant
                </Button>
            )}

            {room.status === "grouping" && (
                <>
                    <ReviewPanel
                        room={room}
                        answers={answers}
                        run={run}
                        busy={busy}
                    />
                    <Button
                        disabled={busy}
                        onClick={() => void run(() => showScores(room))}
                    >
                        Afficher les scores
                    </Button>
                </>
            )}

            {room.status === "reveal" && (
                <>
                    <Button
                        disabled={busy}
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
                    disabled={busy}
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
                <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={confirmEnd}
                >
                    Terminer la partie
                </Button>
            )}

            <ErrorMessage message={error} />
        </section>
    );
}
