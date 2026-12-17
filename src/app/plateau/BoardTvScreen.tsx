"use client";

import { AnswerChip } from "@/components/AnswerChip";
import { Confetti } from "@/components/Confetti";
import { Countdown } from "@/components/Countdown";
import { FitToHeight } from "@/components/FitToHeight";
import { Podium, PODIUM_CONFETTI_DELAY_MS } from "@/components/Podium";
import { RoomQrCode } from "@/components/RoomQrCode";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { TextLink } from "@/components/TextLink";
import { SPACE_LABELS, TEAMS } from "@/data/board";
import { COLUMN_LABELS } from "@/data/cards";
import { useBoardRoom } from "@/hooks/useBoardRoom";
import { useServerOffset } from "@/hooks/useServerClock";
import {
    activeSpace,
    choiceOrder,
    currentCommonCard,
    currentFateCard,
    currentQuiz,
    isFrozen,
    teamRanking,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { BoardTrack, TeamPawn } from "./BoardTrack";
import { BoardLabels, roundMoves, TeamName, useTeamLabel } from "./shared";

const LETTERS = ["A", "B", "C", "D"];

function TeamsAside({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const teams = TEAMS.map((_, i) => i + 1).filter((team) =>
        players.some((player) => player.team === team),
    );
    const unplaced = players.filter((player) => !player.team);
    return (
        <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto">
            <h2 className="text-3xl font-bold">Cadeaux</h2>
            {teams.map((team) => (
                <section key={team} className="flex flex-col gap-1">
                    <h3 className="flex items-center gap-2 text-xl">
                        <TeamPawn team={team} />
                        <TeamName team={team} />
                        {room.positions.length > 0 && (
                            <span className="text-snow-300">
                                ~ {room.positions[team - 1]} cases
                            </span>
                        )}
                    </h3>
                    <ul className="flex flex-col gap-1 pl-11 text-lg">
                        {players
                            .filter((player) => player.team === team)
                            .map((player) => (
                                <GiftLine
                                    key={player.id}
                                    player={player}
                                    turn={room.turn}
                                />
                            ))}
                    </ul>
                </section>
            ))}
            {unplaced.length > 0 && (
                <section className="flex flex-col gap-1">
                    <h3 className="text-xl text-snow-300">
                        {room.solo ? "Joueur·euse·s" : "Sans équipe"}
                    </h3>
                    <ul className="flex flex-col gap-1 text-lg">
                        {unplaced.map((player) => (
                            <GiftLine
                                key={player.id}
                                player={player}
                                turn={room.turn}
                            />
                        ))}
                    </ul>
                </section>
            )}
        </aside>
    );
}

function GiftLine({ player, turn }: { player: BoardPlayer; turn: number }) {
    return (
        <li>
            {player.name} ~ cadeau{" "}
            <strong className="text-gold-300">n° {player.gift}</strong>
            {isFrozen(player, turn) && turn > 0 && (
                <span className="text-snow-300"> (gelé)</span>
            )}
        </li>
    );
}

function Lobby({ room, players }: { room: BoardRoom; players: BoardPlayer[] }) {
    const hostJoined = !!room.host_player_id;
    return (
        <div className="flex flex-1 items-center justify-center gap-20">
            <RoomQrCode
                code={room.code}
                forHost={!hostJoined}
                path="/plateau/play"
            />
            <div className="flex max-w-2xl flex-col gap-8">
                <h1 className="text-7xl font-bold">Le plateau de Noël</h1>
                {hostJoined ? (
                    <>
                        <p className="text-3xl">
                            Scannez le QR code ou entrez le code{" "}
                            <strong className="font-display text-7xl tracking-widest text-gold-300">
                                {room.code}
                            </strong>{" "}
                            sur la page Plateau.
                        </p>
                        <p className="text-2xl text-snow-300">
                            {room.solo
                                ? "Chacun pour soi : prenez le cadeau indiqué sur votre téléphone."
                                : "Choisissez votre équipe sur votre téléphone et prenez le cadeau indiqué."}
                        </p>
                    </>
                ) : (
                    <p className="text-4xl">
                        <strong className="text-gold-300">Hôte·sse</strong>,
                        scannez ce QR code pour régler et créer la partie.
                    </p>
                )}
                {players.length > 0 && (
                    <TeamsAside room={room} players={players} />
                )}
            </div>
        </div>
    );
}

function MovesSummary({ moves }: { moves: number[] }) {
    return (
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-3xl">
            {moves.map((steps, i) => (
                <li key={i}>
                    <TeamName team={i + 1} /> :{" "}
                    <strong
                        className={steps ? "text-gold-300" : "text-snow-300"}
                    >
                        +{steps}
                    </strong>
                </li>
            ))}
        </ul>
    );
}

function AnsweredTeams({
    room,
    answers,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
}) {
    const label = useTeamLabel();
    return (
        <ul
            className="mt-auto flex flex-wrap gap-3 text-2xl"
            aria-label="Équipes"
        >
            {room.positions.map((_, i) => {
                const team = i + 1;
                const done = answers.some((answer) => answer.team === team);
                return (
                    <AnswerChip key={team} done={done}>
                        {label(team)}
                        <span className="sr-only">
                            {done ? " : a répondu" : " : réfléchit"}
                        </span>
                    </AnswerChip>
                );
            })}
        </ul>
    );
}

function QuizPanel({
    room,
    answers,
    offset,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    offset: number;
}) {
    const label = useTeamLabel();
    const question = currentQuiz(room);
    if (!question) return null;
    const reveal = room.status === "reveal";
    return (
        <>
            <div className="flex items-start justify-between gap-6">
                <h2 className="text-5xl leading-tight font-bold text-balance">
                    {question.prompt}
                </h2>
                {!reveal && (
                    <Countdown
                        endsAt={room.round_ends_at}
                        offset={offset}
                        size="phone"
                    />
                )}
            </div>
            <ol className="grid grid-cols-2 gap-4">
                {choiceOrder(room).map((choice, i) => {
                    const right = reveal && choice === question.answer;
                    const teams = answers
                        .filter((answer) => answer.choice === choice)
                        .map((answer) => label(answer.team));
                    return (
                        <li
                            key={choice}
                            className={`rounded-xl p-4 text-3xl ${right ? "bg-gold-300 text-pine-950" : "bg-pine-900"}`}
                        >
                            <strong>{LETTERS[i]}.</strong>{" "}
                            {question.choices[choice]}
                            {reveal && teams.length > 0 && (
                                <span className="block text-xl">
                                    {teams.join(", ")}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
            {reveal ? (
                <MovesSummary moves={roundMoves(room, answers)} />
            ) : (
                <AnsweredTeams room={room} answers={answers} />
            )}
        </>
    );
}

function CommonPanel({
    room,
    answers,
    offset,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    offset: number;
}) {
    const card = currentCommonCard(room);
    if (!card) return null;
    const reveal = room.status === "reveal";
    return (
        <>
            <div className="flex items-start justify-between gap-6">
                <div className="flex flex-col gap-2">
                    <p className="text-2xl text-gold-300">Esprit commun</p>
                    <h2 className="text-6xl font-bold text-balance">
                        {card.prompt}
                    </h2>
                </div>
                {!reveal && (
                    <Countdown
                        endsAt={room.round_ends_at}
                        offset={offset}
                        size="phone"
                    />
                )}
            </div>
            {reveal ? (
                <>
                    <table className="text-2xl">
                        <thead>
                            <tr className="text-left text-snow-300">
                                <th className="pr-6 font-normal">Équipe</th>
                                <th className="pr-6 font-normal">
                                    {COLUMN_LABELS.common.most.title}
                                </th>
                                <th className="font-normal">
                                    {COLUMN_LABELS.common.least.title}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {answers.map((answer) => (
                                <tr key={answer.id}>
                                    <td className="pr-6">
                                        <TeamName team={answer.team} />
                                    </td>
                                    <td className="pr-6">
                                        {answer.most || "—"}
                                    </td>
                                    <td>{answer.least || "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <MovesSummary moves={roundMoves(room, answers)} />
                </>
            ) : (
                <>
                    <p className="text-3xl text-snow-300">
                        Écrivez la réponse la plus citée et la moins citée.
                    </p>
                    <AnsweredTeams room={room} answers={answers} />
                </>
            )}
        </>
    );
}

function CenterPanel({
    room,
    answers,
    offset,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    offset: number;
}) {
    const team = room.active_team ?? 1;
    const space = activeSpace(room);
    const fate = currentFateCard(room);

    switch (room.status) {
        case "rolling":
            return (
                <p className="m-auto text-center text-6xl font-bold">
                    Au tour de <TeamName team={team} /> :
                    <br />
                    lancez le dé !
                </p>
            );
        case "landed":
            return (
                <div className="m-auto flex flex-col items-center gap-4 text-center">
                    <p className="font-display text-9xl text-gold-300">
                        {room.die}
                    </p>
                    <p className="text-5xl">
                        <TeamName team={team} /> tombe sur{" "}
                        <strong>{space ? SPACE_LABELS[space] : ""}</strong>
                    </p>
                </div>
            );
        case "answering":
        case "reveal":
            return space === "common" ? (
                <CommonPanel room={room} answers={answers} offset={offset} />
            ) : (
                <QuizPanel room={room} answers={answers} offset={offset} />
            );
        case "fate":
            return fate ? (
                <div className="m-auto flex max-w-3xl flex-col items-center gap-6 rounded-2xl bg-berry-600 p-10 text-center text-white">
                    <p className="text-2xl">Coup du sort</p>
                    <h2 className="text-6xl font-bold">{fate.title}</h2>
                    <p className="text-4xl">{fate.text}</p>
                </div>
            ) : null;
        default:
            return null;
    }
}

function Ranking({ room }: { room: BoardRoom }) {
    const label = useTeamLabel();
    const entries = teamRanking(room).map(({ team, position, rank }) => ({
        id: String(team),
        name: label(team),
        rank: rank - 1,
        score: `${position} case${position > 1 ? "s" : ""}`,
    }));
    return (
        <>
            <FitToHeight className="flex-1">
                <div className="flex flex-col items-center gap-10">
                    <h1 className="text-center text-7xl font-bold">
                        Classement final
                    </h1>
                    <Podium entries={entries} />
                    <p className="text-3xl">
                        Chacun·e repart avec le cadeau qu&apos;il ou elle a en
                        main !
                    </p>
                    <p className="text-2xl text-snow-300">
                        L&apos;hôte·sse peut relancer une partie depuis son
                        téléphone.
                    </p>
                    <TextLink href="/plateau">Quitter la partie</TextLink>
                </div>
            </FitToHeight>
            <Confetti delayMs={PODIUM_CONFETTI_DELAY_MS} />
        </>
    );
}

export function BoardTvScreen({ code }: { code: string }) {
    const state = useBoardRoom(code);
    const offset = useServerOffset();

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    const totalTurns = room.rounds * room.positions.length;

    return (
        <BoardLabels room={room} players={players}>
            <main className="flex h-dvh gap-8 overflow-hidden p-8">
                {room.status === "lobby" ? (
                    <Lobby room={room} players={players} />
                ) : room.status === "ended" ? (
                    <Ranking room={room} />
                ) : (
                    <>
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                            <p className="text-xl text-snow-300">
                                Partie {room.code} ~ lancer {room.turn}/
                                {totalTurns}
                            </p>
                            <div className="min-h-0 flex-1">
                                <BoardTrack
                                    positions={room.positions}
                                    activeTeam={room.active_team}
                                >
                                    <CenterPanel
                                        room={room}
                                        answers={answers}
                                        offset={offset}
                                    />
                                </BoardTrack>
                            </div>
                        </div>
                        <TeamsAside room={room} players={players} />
                    </>
                )}
            </main>
        </BoardLabels>
    );
}
