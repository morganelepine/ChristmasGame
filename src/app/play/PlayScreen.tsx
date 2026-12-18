"use client";

import { CardPrompt } from "@/components/CardPrompt";
import { ClaimRequests } from "@/components/ClaimRequests";
import {
    CARD_TYPE_LABELS,
    COLUMN_LABELS,
    currentCard,
    currentCardType,
    HOST_REVIEWING,
} from "@/data/cards";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { Confetti } from "@/components/Confetti";
import { Crown } from "@/components/Crown";
import { rankPlayers, Scoreboard } from "@/components/Scoreboard";
import { useAutoReveal } from "@/hooks/useAutoReveal";
import { useRememberGame } from "@/hooks/useLastGame";
import { usePresence } from "@/hooks/usePresence";
import { useRoom } from "@/hooks/useRoom";
import { useServerOffset } from "@/hooks/useServerClock";
import { countOf } from "@/lib/format";
import { pendingPoints } from "@/lib/room";
import { computeRound } from "@/lib/scoring";
import type { Answer, Player, Room } from "@/lib/types";
import { AnswerForm } from "./AnswerForm";
import { HostControls } from "./HostControls";
import { JoinForm } from "./JoinForm";

function MyRoundResult({
    room,
    me,
    answers,
}: {
    room: Room;
    me: Player;
    answers: Answer[];
}) {
    const myAnswer = answers.find((answer) => answer.player_id === me.id);
    const type = currentCardType(room);
    const result = computeRound(answers, room, type);
    const pointsFor = (column: "most" | "least") =>
        result[column].find((group) => group.playerIds.includes(me.id))
            ?.points ?? 0;
    const total = result.points[me.id] ?? 0;

    return (
        <div className="flex flex-col gap-3 rounded-2xl surface p-5">
            {myAnswer ? (
                <>
                    <p>
                        {COLUMN_LABELS[type].most.title} :{" "}
                        <strong>{myAnswer.most || "—"}</strong> → +
                        {pointsFor("most")}
                    </p>
                    <p>
                        {COLUMN_LABELS[type].least.title} :{" "}
                        <strong>{myAnswer.least || "—"}</strong> → +
                        {pointsFor("least")}
                    </p>
                </>
            ) : (
                <p>Pas de réponse pour cette carte.</p>
            )}
            <p className="text-2xl font-bold text-accent">
                +{countOf(total, "point")}
            </p>
            <p className="text-sm text-ink-muted">Le détail est sur la TV.</p>
        </div>
    );
}

// Phase changes replace the whole screen: newly inserted role="status" blocks are often
// not read, so one live region that stays mounted announces each phase instead.
function announcementFor(
    room: Room,
    me: Player,
    iWon: boolean,
    answers: Answer[],
): string {
    switch (room.status) {
        case "answering": {
            if (answers.some((answer) => answer.player_id === me.id)) {
                return "Réponses verrouillées. En attente des autres joueur·euse·s.";
            }
            const card = currentCard(room);
            return card
                ? `${CARD_TYPE_LABELS[card.type]}, carte ${room.round} : ${card.prompt}`
                : "";
        }
        case "grouping":
            return HOST_REVIEWING;
        case "reveal": {
            const points = pendingPoints(room, answers)[me.id] ?? 0;
            return `Scores affichés : ${countOf(points, "point")} pour vous sur cette carte.`;
        }
        case "ended":
            return iWon
                ? "Partie terminée. Vous avez gagné !"
                : "Partie terminée. Le classement final est affiché.";
        default:
            return "";
    }
}

export function PlayScreen({ code }: { code: string }) {
    const state = useRoom(code);
    const offset = useServerOffset();
    const me =
        state.status === "ready"
            ? state.players.find((player) => player.user_id === state.userId)
            : undefined;
    const isHost =
        state.status === "ready" && !!me && state.room.host_player_id === me.id;
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        me?.id ?? null,
    );
    useAutoReveal(state, offset, isHost, presence);
    useRememberGame("play", code, !!me);

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    const iWon =
        room.status === "ended" &&
        !!me &&
        rankPlayers(players).find((player) => player.id === me.id)?.rank === 0;

    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-5 pt-10 text-center">
            <p aria-live="polite" className="sr-only">
                {me ? announcementFor(room, me, iWon, answers) : ""}
            </p>
            {!me ? (
                room.status === "ended" ? (
                    <p className="text-xl">Cette partie est terminée.</p>
                ) : (
                    <JoinForm
                        room={room}
                        players={players}
                        presence={presence}
                        userId={state.userId}
                    />
                )
            ) : (
                <>
                    {isHost && <ClaimRequests players={players} />}

                    {room.status !== "answering" && (
                        <p className="text-ink-muted">
                            Vous jouez en tant que{" "}
                            <strong className="text-ink">{me.name}</strong>
                        </p>
                    )}

                    {room.status === "lobby" && (
                        <p className="text-xl">
                            {isHost
                                ? "Lancez la partie quand tout le monde est là."
                                : "En attente du lancement par l'hôte·sse…"}
                        </p>
                    )}

                    {room.status === "answering" && (
                        <AnswerForm
                            key={room.round}
                            room={room}
                            me={me}
                            players={players}
                            answers={answers}
                            offset={offset}
                        />
                    )}

                    {room.status === "grouping" && (
                        <>
                            <CardPrompt room={room} size="phone" />
                            {!isHost && (
                                <p className="text-xl">{HOST_REVIEWING}</p>
                            )}
                        </>
                    )}

                    {room.status === "reveal" && (
                        <>
                            <CardPrompt room={room} size="phone" />
                            <MyRoundResult
                                room={room}
                                me={me}
                                answers={answers}
                            />
                        </>
                    )}

                    {room.status === "ended" && (
                        <>
                            {iWon && (
                                <div className="pop-in flex flex-col items-center gap-2">
                                    <Crown className="w-24" />
                                    <p className="font-display text-4xl text-accent">
                                        Vous avez gagné !
                                    </p>
                                    <Confetti />
                                </div>
                            )}
                            <h1 className="text-3xl font-bold">
                                Classement final
                            </h1>
                            <Scoreboard players={players} highlightId={me.id} />
                        </>
                    )}

                    {room.status === "reveal" && !isHost && (
                        <Scoreboard
                            players={players}
                            roundPoints={pendingPoints(room, answers)}
                            highlightId={me.id}
                        />
                    )}

                    {isHost && (
                        <HostControls
                            room={room}
                            players={players}
                            answers={answers}
                        />
                    )}
                </>
            )}
        </main>
    );
}
