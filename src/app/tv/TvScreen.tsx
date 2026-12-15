"use client";

import { useState } from "react";
import { CardPrompt } from "@/components/CardPrompt";
import { ClaimRequests } from "@/components/ClaimRequests";
import { currentCardType } from "@/data/cards";
import { Countdown } from "@/components/Countdown";
import { FitToHeight } from "@/components/FitToHeight";
import { Garland } from "@/components/Garland";
import { Confetti } from "@/components/Confetti";
import { Podium, PODIUM_CONFETTI_DELAY_MS } from "@/components/Podium";
import { RevealBoard, revealDurationMs } from "@/components/RevealBoard";
import { RoomQrCode } from "@/components/RoomQrCode";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { Scoreboard } from "@/components/Scoreboard";
import { SnowBank } from "@/components/SnowBank";
import { SoundToggle } from "@/components/SoundToggle";
import { useAutoReveal } from "@/hooks/useAutoReveal";
import { useRememberGame } from "@/hooks/useLastGame";
import { usePresence, type Presence } from "@/hooks/usePresence";
import { useRoom } from "@/hooks/useRoom";
import { useServerOffset } from "@/hooks/useServerClock";
import { pendingPoints } from "@/lib/room";
import { computeRound } from "@/lib/scoring";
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
        <ul
            className="flex flex-wrap gap-3 text-2xl"
            aria-label="Joueur·euse·s"
        >
            {players.map((player) => {
                const done =
                    room.status === "answering" && answered.has(player.id);
                const absent = !done && presence.isAbsent(player.id);
                return (
                    <li
                        key={player.id}
                        className={`pop-in rounded-full px-5 py-2 ${done ? "chip-done bg-gold-300 text-pine-950" : "surface"} ${absent ? "opacity-50" : ""}`}
                    >
                        {player.name}
                        {player.id === room.host_player_id && (
                            <span> ~ hôte·sse</span>
                        )}
                        {absent && <span> ~ absent·e</span>}
                        {done && (
                            <>
                                <span aria-hidden> ✓</span>
                                <span className="sr-only">, a répondu</span>
                            </>
                        )}
                    </li>
                );
            })}
        </ul>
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
    useRememberGame("tv", code, state.status === "ready");

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    const progress =
        room.status === "ended" ? 1 : room.round / room.deck.length;

    return (
        <main className="flex h-dvh flex-col gap-10 overflow-hidden px-12 pt-16 pb-[11vh]">
            <Garland />
            <SoundToggle enabled={soundOn} onChange={setSoundOn} />
            {canControl && (
                <div className="fixed bottom-6 left-6 z-10 flex max-w-xl flex-col gap-4">
                    <ClaimRequests players={players} />
                    <HostRescue
                        room={room}
                        players={players}
                        presence={presence}
                    />
                </div>
            )}

            <SnowBank progress={progress} />
            {room.status === "lobby" && !room.host_player_id && (
                <div className="flex flex-1 items-center justify-center gap-20">
                    <RoomQrCode code={room.code} forHost />
                    <div className="flex max-w-2xl flex-col gap-8">
                        <h1 className="text-7xl font-bold">
                            Les Esprits de Noël
                        </h1>
                        <p className="text-4xl">
                            <strong className="text-gold-300">Hôte·sse</strong>,
                            scannez ce QR code pour ouvrir la partie.
                        </p>
                        <p className="text-2xl text-snow-300">
                            Les autres joueur·euse·s pourront rejoindre juste
                            après.
                        </p>
                    </div>
                </div>
            )}

            {room.status === "lobby" && room.host_player_id && (
                <div className="flex flex-1 items-center justify-center gap-20">
                    <RoomQrCode code={room.code} />
                    <div className="flex max-w-2xl flex-col gap-8">
                        <h1 className="text-7xl font-bold">
                            Les Esprits de Noël
                        </h1>
                        <p className="text-3xl">
                            Scannez le QR code ou entrez le code{" "}
                            <strong className="font-display text-7xl tracking-widest text-gold-300">
                                {room.code}
                            </strong>
                        </p>
                        <p className="text-2xl text-snow-300">
                            {`${players.length} joueur·euse${players.length > 1 ? "·s" : ""} connecté·e${players.length > 1 ? "·s" : ""}`}
                        </p>
                        <PlayerChips
                            players={players}
                            answers={answers}
                            room={room}
                            presence={presence}
                        />
                    </div>
                </div>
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
                        <p className="text-3xl text-snow-300">
                            Désignez{" "}
                            <strong className="text-snow-50">
                                le ou la plus susceptible
                            </strong>{" "}
                            et{" "}
                            <strong className="text-snow-50">
                                le ou la moins susceptible
                            </strong>{" "}
                            : votez comme la majorité.
                        </p>
                    ) : (
                        <p className="text-3xl text-snow-300">
                            Écrivez{" "}
                            <strong className="text-snow-50">
                                la réponse la plus citée
                            </strong>{" "}
                            et{" "}
                            <strong className="text-snow-50">
                                la moins citée
                            </strong>{" "}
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
                    <p className="text-4xl text-snow-300" role="status">
                        L&apos;hôte·sse vérifie les réponses…
                    </p>
                </div>
            )}

            {room.status === "reveal" && (
                <FitToHeight className="flex-1">
                    <div className="grid grid-cols-[1fr_24rem] gap-12">
                        <div className="flex flex-col gap-6">
                            <CardPrompt room={room} size="tvCompact" />
                            <RevealBoard
                                answers={answers}
                                players={players}
                                review={room}
                                type={currentCardType(room)}
                            />
                        </div>
                        <aside className="flex flex-col gap-4">
                            <h2 className="text-3xl font-bold">Classement</h2>
                            <Scoreboard
                                players={players}
                                roundPoints={pendingPoints(room, answers)}
                                size="tv"
                                revealDelayMs={revealDurationMs(
                                    computeRound(
                                        answers,
                                        room,
                                        currentCardType(room),
                                    ),
                                )}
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
                            <Podium players={players} />
                        </div>
                    </FitToHeight>
                    <Confetti delayMs={PODIUM_CONFETTI_DELAY_MS} />
                </>
            )}
        </main>
    );
}
