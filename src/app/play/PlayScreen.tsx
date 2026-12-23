"use client";

import { useEffect } from "react";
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
import { GameOver } from "@/components/GameOver";
import { PlayerChips } from "@/components/PlayerChips";
import { RevealBoard, revealDurationMs } from "@/components/RevealBoard";
import { rankPlayers, Scoreboard } from "@/components/Scoreboard";
import { useAutoReveal } from "@/hooks/useAutoReveal";
import { useRememberGame } from "@/hooks/useLastGame";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import { usePresence } from "@/hooks/usePresence";
import { myPlayer } from "@/hooks/useRealtimeRoom";
import { useRoom } from "@/hooks/useRoom";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { useServerOffset } from "@/hooks/useServerClock";
import { countOf } from "@/lib/format";
import { unlockAudioOnFirstGesture } from "@/lib/sound";
import { GAME_PATHS } from "@/lib/games";
import { pendingPoints, restartGame, roundResult, takeHost } from "@/lib/room";
import type { RoundResult } from "@/lib/scoring";
import type { Answer, Player, Room } from "@/lib/types";
import { AnswerForm } from "./AnswerForm";
import { HostRescue } from "@/components/HostRescue";
import { HostControls } from "./HostControls";
import { JoinForm } from "./JoinForm";
import { PhoneLobby } from "@/components/PhoneLobby";

function MyRoundResult({
    room,
    me,
    answers,
    result,
}: {
    room: Room;
    me: Player;
    answers: Answer[];
    result: RoundResult;
}) {
    const myAnswer = answers.find((answer) => answer.player_id === me.id);
    const type = currentCardType(room);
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
    roundPoints: Record<string, number>,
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
            const points = roundPoints[me.id] ?? 0;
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
    const { played } = usePlayedCards();
    const me = myPlayer(state);
    const isHost =
        state.status === "ready" && !!me && state.room.host_player_id === me.id;
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        me?.id ?? null,
    );
    // The last seconds tick; the phone's volume turns it down.
    useEffect(unlockAudioOnFirstGesture, []);
    useAutoReveal(state, offset, isHost, presence);
    useScrollToTop(
        state.status === "ready"
            ? `${state.room.status}:${state.room.round}`
            : null,
    );
    useRememberGame(
        state.status === "ready" ? state.room.game : "common",
        "play",
        code,
        !!me,
    );

    if (state.status !== "ready")
        return <RoomStatusScreen state={state} retryGame="common" />;
    const { room, players, answers } = state;
    const iWon =
        room.status === "ended" &&
        !!me &&
        rankPlayers(players).find((player) => player.id === me.id)?.rank === 0;
    // Computed once for the announcement, the result card and the scoreboard.
    const result = room.status === "reveal" ? roundResult(room, answers) : null;
    const roundPoints = pendingPoints(room, result);
    const iAnswered =
        !!me && answers.some((answer) => answer.player_id === me.id);

    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-5 pt-10 text-center">
            <p aria-live="polite" className="sr-only">
                {me
                    ? announcementFor(room, me, iWon, answers, roundPoints)
                    : ""}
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
                    {!isHost && (
                        <HostRescue
                            hostId={room.host_player_id}
                            players={players}
                            presence={presence}
                            takeOver={() => takeHost(room)}
                        />
                    )}

                    {room.status !== "answering" && (
                        <p className="text-ink-muted">
                            Vous jouez en tant que{" "}
                            <strong className="text-ink">{me.name}</strong>
                            {/* Kept in sight so people can (re)join. */}
                            {` ~ partie ${room.code}`}
                        </p>
                    )}

                    {room.status === "lobby" && (
                        <p className="text-xl">
                            {isHost
                                ? "Lancez la partie quand tout le monde est là."
                                : "En attente du lancement par l'hôte·sse…"}
                        </p>
                    )}

                    {room.status === "lobby" && (
                        <PhoneLobby
                            game={room.game}
                            code={room.code}
                            players={players}
                            hostId={room.host_player_id}
                            presence={presence}
                        />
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

                    {room.status === "answering" && iAnswered && (
                        <PlayerChips
                            players={players}
                            hostId={room.host_player_id}
                            answered={
                                new Set(
                                    answers.map((answer) => answer.player_id),
                                )
                            }
                            presence={presence}
                            size="phone"
                            centered
                        />
                    )}

                    {room.status === "grouping" && (
                        <>
                            <CardPrompt room={room} />
                            {!isHost && (
                                <p className="text-xl">{HOST_REVIEWING}</p>
                            )}
                        </>
                    )}

                    {result && (
                        <>
                            <CardPrompt room={room} />
                            <MyRoundResult
                                room={room}
                                me={me}
                                answers={answers}
                                result={result}
                            />
                            <RevealBoard
                                result={result}
                                answers={answers}
                                players={players}
                                type={currentCardType(room)}
                            />
                        </>
                    )}

                    {room.status === "ended" && (
                        <GameOver
                            won={iWon}
                            homeHref={GAME_PATHS[room.game].home}
                            replay={
                                isHost
                                    ? () =>
                                          restartGame(
                                              room,
                                              new Set(Object.keys(played)),
                                          )
                                    : undefined
                            }
                        >
                            <Scoreboard players={players} highlightId={me.id} />
                        </GameOver>
                    )}

                    {result && (
                        <Scoreboard
                            players={players}
                            roundPoints={roundPoints}
                            highlightId={me.id}
                            revealDelayMs={revealDurationMs(result)}
                            title="Classement"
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
