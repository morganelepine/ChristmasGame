"use client";

import { useState } from "react";
import { CardPrompt } from "@/components/CardPrompt";
import { ClaimRequests } from "@/components/ClaimRequests";
import {
    CARD_TYPE_LABELS,
    currentCardType,
    HOST_REVIEWING,
} from "@/data/cards";
import { Countdown } from "@/components/Countdown";
import { FitToHeight } from "@/components/FitToHeight";
import { AnswerChipList } from "@/components/AnswerChip";
import { Confetti } from "@/components/Confetti";
import {
    Podium,
    PODIUM_CONFETTI_DELAY_MS,
    playerPodium,
} from "@/components/Podium";
import { RevealBoard, revealDurationMs } from "@/components/RevealBoard";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { Scoreboard } from "@/components/Scoreboard";
import { SnowBank } from "@/components/SnowBank";
import { SoundToggle } from "@/components/SoundToggle";
import { TvLobby } from "@/components/TvLobby";
import { useAutoReveal } from "@/hooks/useAutoReveal";
import { useRememberGame } from "@/hooks/useLastGame";
import { usePresence, type Presence } from "@/hooks/usePresence";
import { useRoom } from "@/hooks/useRoom";
import { useServerOffset } from "@/hooks/useServerClock";
import { pendingPoints, roundResult, transferHost } from "@/lib/room";
import { countOf, plural } from "@/lib/format";
import { HostRescue } from "./HostRescue";
import type { Answer, Player, Room } from "@/lib/types";

function PlayerChips({
    players,
    answers,
    room,
    presence,
}: {
    players: Player[];
    answers: Answer[];
    room: Room;
    presence: Presence;
}) {
    const answered = new Set(answers.map((answer) => answer.player_id));
    return (
        <AnswerChipList
            label="Joueur·euse·s"
            items={players.map((player) => {
                const done =
                    room.status === "answering" && answered.has(player.id);
                const absent = !done && presence.isAbsent(player.id);
                return {
                    id: player.id,
                    done,
                    dimmed: absent,
                    label: (
                        <>
                            {player.name}
                            {player.id === room.host_player_id && " ~ hôte·sse"}
                            {absent && " ~ absent·e"}
                        </>
                    ),
                };
            })}
        />
    );
}

export function TvScreen({ code }: { code: string }) {
    const [soundOn, setSoundOn] = useState(true);
    const state = useRoom(code);
    const offset = useServerOffset();
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        null,
    );
    // Opened elsewhere with the code, this screen can show the game but not control it.
    const canControl =
        state.status === "ready" && state.room.tv_user_id === state.userId;
    useAutoReveal(state, offset, canControl, presence);
    useRememberGame(
        state.status === "ready" ? state.room.game : "common",
        "tv",
        code,
        state.status === "ready",
    );

    if (state.status !== "ready")
        return <RoomStatusScreen state={state} game={null} />;
    const { room, players, answers } = state;
    const progress =
        room.status === "ended" ? 1 : room.round / room.deck.length;
    const result = room.status === "reveal" ? roundResult(room, answers) : null;

    return (
        <main className="flex h-dvh flex-col gap-10 overflow-hidden px-12 pt-16 pb-[11vh]">
            <SoundToggle enabled={soundOn} onChange={setSoundOn} />
            {canControl && (
                <div className="fixed bottom-6 left-6 z-10 flex max-w-xl flex-col gap-4">
                    <ClaimRequests players={players} />
                    <HostRescue
                        hostId={room.host_player_id}
                        players={players}
                        presence={presence}
                        transfer={(playerId) => transferHost(room, playerId)}
                    />
                </div>
            )}

            <SnowBank progress={progress} />
            {room.status === "lobby" && (
                <TvLobby
                    game={room.game}
                    code={room.code}
                    title={CARD_TYPE_LABELS[room.game]}
                    hostJoined={!!room.host_player_id}
                >
                    {room.host_player_id && (
                        <>
                            <p className="text-2xl text-ink-muted">
                                {countOf(
                                    players.length,
                                    "joueur·euse",
                                    "joueur·euse·s",
                                )}{" "}
                                {plural(
                                    players.length,
                                    "connecté·e",
                                    "connecté·e·s",
                                )}
                            </p>
                            <PlayerChips
                                players={players}
                                answers={answers}
                                room={room}
                                presence={presence}
                            />
                        </>
                    )}
                </TvLobby>
            )}

            {room.status === "answering" && (
                <>
                    <div className="flex items-start justify-between gap-10">
                        <CardPrompt room={room} size="tv" />
                        <Countdown
                            endsAt={room.round_ends_at}
                            offset={offset}
                            size="tv"
                            ticking={soundOn}
                        />
                    </div>
                    {currentCardType(room) === "who" ? (
                        <p className="text-3xl text-ink-muted">
                            Désignez{" "}
                            <strong className="text-ink">
                                le ou la plus susceptible
                            </strong>{" "}
                            et{" "}
                            <strong className="text-ink">
                                le ou la moins susceptible
                            </strong>{" "}
                            : votez comme la majorité.
                        </p>
                    ) : (
                        <p className="text-3xl text-ink-muted">
                            Écrivez{" "}
                            <strong className="text-ink">
                                la réponse la plus citée
                            </strong>{" "}
                            et{" "}
                            <strong className="text-ink">la moins citée</strong>{" "}
                            selon vous.
                        </p>
                    )}
                    <div className="mt-auto flex flex-col gap-4">
                        <p className="text-2xl" aria-live="polite">
                            {answers.length}/{players.length} ont répondu
                        </p>
                        <PlayerChips
                            players={players}
                            answers={answers}
                            room={room}
                            presence={presence}
                        />
                    </div>
                </>
            )}

            {room.status === "grouping" && (
                <div className="flex flex-col gap-8">
                    <CardPrompt room={room} size="tv" />
                    <p className="text-4xl text-ink-muted" role="status">
                        {HOST_REVIEWING}
                    </p>
                </div>
            )}

            {result && (
                <FitToHeight className="flex-1">
                    <div className="grid grid-cols-[1fr_24rem] gap-12">
                        <div className="flex flex-col gap-6">
                            <CardPrompt room={room} size="tvCompact" />
                            <RevealBoard
                                result={result}
                                answers={answers}
                                players={players}
                                type={currentCardType(room)}
                            />
                        </div>
                        <aside className="flex flex-col gap-4">
                            <h2 className="text-3xl font-bold">Classement</h2>
                            <Scoreboard
                                players={players}
                                roundPoints={pendingPoints(room, result)}
                                size="tv"
                                revealDelayMs={revealDurationMs(result)}
                            />
                        </aside>
                    </div>
                </FitToHeight>
            )}

            {room.status === "ended" && (
                <>
                    <FitToHeight className="flex-1">
                        <div className="flex flex-col gap-10">
                            <h1 className="text-center text-7xl font-bold">
                                Classement final
                            </h1>
                            <Podium entries={playerPodium(players)} />
                        </div>
                    </FitToHeight>
                    <Confetti delayMs={PODIUM_CONFETTI_DELAY_MS} />
                </>
            )}
        </main>
    );
}
