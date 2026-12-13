"use client";

import { useId } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useAction } from "@/hooks/useAction";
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
import { ReviewPanel } from "./ReviewPanel";

const TIMER_OPTIONS = [20, 30, 45, 60, 90];

type Props = { room: Room; players: Player[]; answers: Answer[] };

export function HostControls({ room, players, answers }: Props) {
    const { run, busy, error } = useAction();
    const timerId = useId();
    const confirmEnd = () => {
        if (window.confirm("Terminer la partie et afficher le classement ?"))
            void run(() => endGame(room, players, answers));
    };

    return (
        <section
            aria-labelledby={`${timerId}-title`}
            className="flex flex-col gap-3 border-t border-snow-300/20 pt-5"
        >
            <h2
                id={`${timerId}-title`}
                className="text-lg font-semibold text-gold-300"
            >
                Vous êtes l&apos;hôte
            </h2>

            {room.status === "lobby" && (
                <>
                    <label htmlFor={timerId} className="font-semibold">
                        Temps par carte
                    </label>
                    <select
                        id={timerId}
                        value={room.timer_seconds}
                        disabled={busy}
                        onChange={(event) =>
                            void run(() =>
                                setTimer(room, Number(event.target.value)),
                            )
                        }
                        className="min-h-12 rounded-xl border border-snow-300/40 bg-pine-950 px-4 text-lg"
                    >
                        {TIMER_OPTIONS.map((seconds) => (
                            <option key={seconds} value={seconds}>
                                {seconds} secondes
                            </option>
                        ))}
                    </select>
                    <Button
                        disabled={busy || players.length === 0}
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
                    onClick={() => void run(() => restartGame(room))}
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
