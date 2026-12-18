"use client";

import { useId, useState, type ReactNode } from "react";
import { AnswerChip } from "@/components/AnswerChip";
import { Button } from "@/components/Button";
import { Confetti } from "@/components/Confetti";
import { Countdown } from "@/components/Countdown";
import { FitToHeight } from "@/components/FitToHeight";
import { Podium, PODIUM_CONFETTI_DELAY_MS } from "@/components/Podium";
import { RoomQrCode } from "@/components/RoomQrCode";
import { RejectedBadge } from "@/components/RejectedBadge";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { TextLink } from "@/components/TextLink";
import {
    LIST_PARTIAL,
    LIST_TARGET,
    REWARDS,
    SPACE_LABELS,
    TEAMS,
} from "@/data/board";
import { COLUMN_LABELS } from "@/data/cards";
import { useBoardRoom } from "@/hooks/useBoardRoom";
import { usePresence } from "@/hooks/usePresence";
import { useServerOffset } from "@/hooks/useServerClock";
import {
    activeSpace,
    choiceOrder,
    commonColumnPoints,
    currentCommonCard,
    commonMoves,
    currentChallenge,
    currentImpostorCard,
    impostorOf,
    quizMoves,
    currentFateCard,
    currentQuiz,
    currentWhoCard,
    whoMoves,
    whoRound,
    whoTeamPoints,
    isFrozen,
    teamRanking,
    type ColumnScore,
} from "@/lib/boardRules";
import { transferBoardHost } from "@/lib/board";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { HostRescue } from "../tv/HostRescue";
import { BoardTrack, TeamPawn } from "./BoardTrack";
import {
    BoardLabels,
    cases,
    roundMoves,
    TeamName,
    useTeamLabel,
} from "./shared";

const LETTERS = ["A", "B", "C", "D"];

function GiftList({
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
        <div className="flex flex-col gap-4">
            {teams.map((team) => (
                <section key={team} className="flex flex-col gap-1">
                    <h3 className="flex items-center gap-2 text-xl">
                        <TeamPawn team={team} />
                        <TeamName team={team} />
                        {room.positions.length > 0 && (
                            <span className="text-ink-muted">
                                ~ {cases(room.positions[team - 1])}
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
                                    room={room}
                                />
                            ))}
                    </ul>
                </section>
            ))}
            {unplaced.length > 0 && (
                <section className="flex flex-col gap-1">
                    {/* In solo mode the section title already says who is listed. */}
                    {!room.solo && (
                        <h3 className="text-xl text-ink-muted">Sans équipe</h3>
                    )}
                    <ul className="flex flex-col gap-1 text-lg">
                        {unplaced.map((player) => (
                            <GiftLine
                                key={player.id}
                                player={player}
                                room={room}
                            />
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

function GiftLine({ player, room }: { player: BoardPlayer; room: BoardRoom }) {
    if (!room.gifts) return <li>{player.name}</li>;
    return (
        <li>
            {player.name} ~ cadeau{" "}
            <strong className="text-accent">n° {player.gift}</strong>
            {isFrozen(player, room.turn) && room.turn > 0 && (
                <span className="text-ink-muted"> (gelé)</span>
            )}
        </li>
    );
}

// Closed by default so the board gets the whole width; it opens over the board.
function GiftsDrawer({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    return (
        <>
            <Button
                variant="secondary"
                size="sm"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen(!open)}
                className="px-5"
            >
                {open
                    ? "Fermer le détail de l'avancement"
                    : "Voir le détail de l'avancement"}
            </Button>
            <aside
                id={panelId}
                hidden={!open}
                aria-label="Avancement"
                className="surface absolute top-full right-0 z-10 mt-3 max-h-[calc(100dvh-9rem)] w-96 overflow-y-auto rounded-xl p-6 shadow-xl"
            >
                <GiftList room={room} players={players} />
            </aside>
        </>
    );
}

function lobbyHint(room: BoardRoom) {
    if (!room.solo)
        return `Choisissez votre équipe sur votre téléphone${room.gifts ? "\net prenez le cadeau indiqué" : ""}.`;
    return room.gifts
        ? "Chacun pour soi : prenez le cadeau indiqué sur votre téléphone."
        : "Chacun pour soi : chaque personne a son propre pion.";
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
                            <strong className="font-display text-7xl tracking-widest text-accent">
                                {room.code}
                            </strong>{" "}
                            sur la page Plateau.
                        </p>
                        <p className="text-2xl text-ink-muted">
                            {lobbyHint(room)}
                        </p>
                    </>
                ) : (
                    <p className="text-4xl">
                        <strong className="text-accent">Hôte·sse</strong>,
                        scanne ce QR code pour régler et créer la partie.
                    </p>
                )}
                {players.length > 0 && (
                    <section className="flex flex-col gap-4">
                        <h2 className="text-3xl font-bold">
                            {room.gifts ? "Cadeaux" : "Joueur·euse·s"}
                        </h2>
                        <GiftList room={room} players={players} />
                    </section>
                )}
            </div>
        </div>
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
            className="flex flex-wrap justify-center gap-3 text-2xl"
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
    const question = currentQuiz(room);
    if (!question) return null;
    const reveal = room.status === "reveal";
    const moves = reveal ? quizMoves(room, question, answers) : [];
    return (
        <>
            <div className="flex items-center justify-center gap-6">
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
            <ol className="grid w-full max-w-5xl grid-cols-2 gap-4">
                {choiceOrder(room).map((choice, i) => {
                    const right = reveal && choice === question.answer;
                    const teams = answers
                        .filter((answer) => answer.choice === choice)
                        .map((answer) => answer.team);
                    return (
                        <li
                            key={choice}
                            className={`rounded-xl p-4 text-3xl ${right ? "bg-yellow text-ink" : "bg-cream"}`}
                        >
                            <strong>{LETTERS[i]}.</strong>{" "}
                            {question.choices[choice]}
                            {/* Points next to each name: no separate summary, more room for the choices. */}
                            {reveal && teams.length > 0 && (
                                <span className="flex flex-wrap justify-center gap-x-5 text-2xl">
                                    {teams.map((team) => (
                                        <span key={team}>
                                            <TeamName team={team} />{" "}
                                            <Points
                                                value={moves[team - 1] ?? 0}
                                            />
                                        </span>
                                    ))}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
            {!reveal && <AnsweredTeams room={room} answers={answers} />}
        </>
    );
}

function Points({ value }: { value: number }) {
    return (
        <strong className={value ? "text-accent" : "text-ink-muted"}>
            {value ? `+${value}` : 0}
        </strong>
    );
}

// Refused answers look as in the card game: struck through, faded, "Refusée" instead of points.
function CommonAnswerCell({
    text,
    score,
}: {
    text: string;
    score?: ColumnScore;
}) {
    if (score?.rejected)
        return (
            <td className="opacity-60">
                <span className="line-through">{text}</span> <RejectedBadge />
            </td>
        );
    return (
        <td>
            {text || "—"} <Points value={score?.points ?? 0} />
        </td>
    );
}

function CommonResults({
    room,
    answers,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
}) {
    const columnPoints = commonColumnPoints(room, answers);
    const moves = commonMoves(room, answers);
    return (
        <table className="border-separate border-spacing-x-10 border-spacing-y-3 text-2xl">
            <thead>
                <tr className="text-ink-muted">
                    <th className="font-normal">Équipe</th>
                    <th className="font-normal">
                        {COLUMN_LABELS.common.most.title}
                    </th>
                    <th className="font-normal">
                        {COLUMN_LABELS.common.least.title}
                    </th>
                    <th className="font-normal">Total</th>
                </tr>
            </thead>
            <tbody>
                {answers.map((answer) => {
                    const points = columnPoints[answer.team - 1];
                    const steps = moves[answer.team - 1] ?? 0;
                    return (
                        <tr key={answer.id}>
                            <td>
                                <TeamName team={answer.team} />
                            </td>
                            <CommonAnswerCell
                                text={answer.most}
                                score={points?.most}
                            />
                            <CommonAnswerCell
                                text={answer.least}
                                score={points?.least}
                            />
                            <td>
                                <Points value={steps} /> case
                                {steps > 1 ? "s" : ""}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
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
            <div className="flex items-center justify-center gap-6">
                <h2 className="text-6xl font-bold text-balance">
                    {card.prompt}
                </h2>
                {room.status === "answering" && (
                    <Countdown
                        endsAt={room.round_ends_at}
                        offset={offset}
                        size="phone"
                    />
                )}
            </div>
            {reveal ? (
                <>
                    <CommonResults room={room} answers={answers} />
                </>
            ) : (
                <>
                    <p className="text-3xl text-ink-muted">
                        {room.status === "grouping"
                            ? "L'hôte·sse vérifie les réponses…"
                            : "Écrivez la réponse la plus citée et la moins citée."}
                    </p>
                    <AnsweredTeams room={room} answers={answers} />
                </>
            )}
        </>
    );
}

function WhoPanel({
    room,
    players,
    answers,
    offset,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    offset: number;
}) {
    const card = currentWhoCard(room);
    if (!card) return null;
    const reveal = room.status === "reveal";
    return (
        <>
            <div className="flex items-center justify-center gap-6">
                <h2 className="text-6xl font-bold text-balance">
                    {card.prompt}
                </h2>
                {!reveal && (
                    <Countdown
                        endsAt={room.round_ends_at}
                        offset={offset}
                        size="phone"
                    />
                )}
            </div>
            {reveal ? (
                <WhoResults room={room} answers={answers} />
            ) : (
                <>
                    <p className="text-3xl text-ink-muted">
                        Chacun·e désigne le ou la plus susceptible et le ou la
                        moins susceptible : votez comme la majorité.
                    </p>
                    <ul
                        className="flex flex-wrap justify-center gap-3 text-2xl"
                        aria-label="Votes"
                    >
                        {players.map((player) => {
                            const done = answers.some(
                                (answer) => answer.player_id === player.id,
                            );
                            return (
                                <AnswerChip key={player.id} done={done}>
                                    {player.name}
                                    <span className="sr-only">
                                        {done ? " : a voté" : " : réfléchit"}
                                    </span>
                                </AnswerChip>
                            );
                        })}
                    </ul>
                </>
            )}
        </>
    );
}

// The names chosen in each column with their votes, then the cases of each team.
function WhoResults({
    room,
    answers,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
}) {
    const round = whoRound(answers);
    const points = whoTeamPoints(room, answers);
    const moves = whoMoves(room, answers);
    return (
        <div className="flex flex-col items-center gap-8 text-2xl">
            <div className="grid grid-cols-2 gap-16">
                {(["most", "least"] as const).map((column) => (
                    <section key={column} className="flex flex-col gap-2">
                        <h3 className="text-3xl text-accent">
                            {COLUMN_LABELS.who[column].title}
                        </h3>
                        <ol className="flex flex-col gap-1">
                            {round[column].map((group) => (
                                <li key={group.key}>
                                    <strong>{group.label}</strong>{" "}
                                    <span className="text-ink-muted">
                                        ({group.playerIds.length} vote
                                        {group.playerIds.length > 1 ? "s" : ""})
                                    </span>{" "}
                                    <Points value={group.points} />
                                </li>
                            ))}
                        </ol>
                    </section>
                ))}
            </div>
            <ul className="flex flex-wrap justify-center gap-x-10 gap-y-2 text-3xl">
                {room.positions.map((_, i) => (
                    <li key={i}>
                        <TeamName team={i + 1} />{" "}
                        <span className="text-ink-muted">
                            ({points[i]} pt{points[i] > 1 ? "s" : ""})
                        </span>{" "}
                        <Points value={moves[i]} />{" "}
                        {moves[i] > 1 ? "cases" : "case"}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ChallengeResult({
    room,
    answers,
    players,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    players: BoardPlayer[];
}) {
    const label = useTeamLabel();
    const space = activeSpace(room);
    const team = room.active_team ?? 1;
    const result = room.challenge_result ?? 0;
    const moves = roundMoves(room, answers, players);
    const winners = moves
        .map((steps, i) => ({ team: i + 1, steps }))
        .filter(({ steps }) => steps > 0);
    let title: string | undefined;
    let outcome: ReactNode;
    if (space === "impostor") {
        const card = currentImpostorCard(room);
        const impostor = impostorOf(room, players);
        title = card && `${card.text} vs. ${card.decoy}`;
        outcome = (
            <>
                L&apos;imposteur était <strong>{impostor?.name}</strong>
                {!room.solo && impostor?.team && <> ({label(impostor.team)})</>}
                {result ? ", démasqué !" : ", et s'en sort !"}
            </>
        );
    } else if (space === "list") {
        title = currentChallenge(room, "list")?.text;
        outcome = (
            <>
                <TeamName team={team} /> : {result} bonne
                {result > 1 ? "s" : ""} réponse{result > 1 ? "s" : ""}
            </>
        );
    } else {
        title = currentChallenge(room, "mime")?.text;
        outcome = result ? (
            <>
                Trouvé par <TeamName team={result} /> !
            </>
        ) : (
            "Personne n'a trouvé."
        );
    }
    return (
        <div className="m-auto flex flex-col items-center gap-8 text-center">
            {title && (
                <h2 className="text-6xl font-bold text-balance">{title}</h2>
            )}
            <p className="text-5xl text-balance">{outcome}</p>
            {winners.length > 0 ? (
                <ul className="flex flex-wrap justify-center gap-x-10 text-4xl">
                    {winners.map(({ team, steps }) => (
                        <li key={team}>
                            <TeamName team={team} /> <Points value={steps} />{" "}
                            {steps > 1 ? "cases" : "case"}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-3xl text-ink-muted">
                    Personne n&apos;avance cette fois.
                </p>
            )}
        </div>
    );
}

function CenterPanel({
    room,
    players,
    answers,
    offset,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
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
                    <p className="font-display text-9xl text-accent">
                        {room.die}
                    </p>
                    <p className="text-5xl">
                        <TeamName team={team} /> tombe sur{" "}
                        <strong>{space ? SPACE_LABELS[space] : ""}</strong>
                    </p>
                </div>
            );
        case "answering":
        case "grouping":
        case "reveal":
            if (space === "mime" || space === "list" || space === "impostor")
                return (
                    <ChallengeResult
                        room={room}
                        answers={answers}
                        players={players}
                    />
                );
            if (space === "who")
                return (
                    <WhoPanel
                        room={room}
                        players={players}
                        answers={answers}
                        offset={offset}
                    />
                );
            return space === "common" ? (
                <CommonPanel room={room} answers={answers} offset={offset} />
            ) : (
                <QuizPanel room={room} answers={answers} offset={offset} />
            );
        case "fate":
            return fate ? (
                <div className="m-auto flex max-w-3xl flex-col items-center gap-6 rounded-2xl bg-red p-10 text-center text-white">
                    <h2 className="text-6xl font-bold">{fate.title}</h2>
                    <p className="text-4xl">{fate.text}</p>
                </div>
            ) : null;
        case "mime": {
            const list =
                space === "list" ? currentChallenge(room, "list") : undefined;
            const countdown = (
                <Countdown
                    endsAt={room.round_ends_at}
                    offset={offset}
                    size="tv"
                />
            );
            if (space === "impostor")
                return (
                    <div className="m-auto flex flex-col items-center gap-8 text-center">
                        <div className="flex items-center gap-8">
                            <h2 className="text-8xl font-bold">Imposteur !</h2>
                        </div>
                        <p className="max-w-4xl text-4xl text-balance">
                            Chacun·e a un mot sur son téléphone, sauf
                            l&apos;imposteur qui en a un autre sans le savoir. À
                            tour de rôle, dites un mot qui évoque le vôtre, puis
                            votez pour démasquer l&apos;imposteur·ice.
                        </p>
                        <p className="text-3xl text-ink-muted">
                            Démasqué : +{REWARDS.correct} case pour les autres
                            équipes ; sinon +{REWARDS.best} cases pour son
                            équipe.
                        </p>
                    </div>
                );
            if (list)
                return (
                    <div className="m-auto flex flex-col items-center gap-8 text-center">
                        <div className="flex items-center gap-8">
                            <h2 className="text-7xl font-bold text-balance">
                                {list.text}
                            </h2>
                            {countdown}
                        </div>
                        <p className="text-5xl">
                            <TeamName team={team} /> répond à voix haute.
                        </p>
                        <p className="text-3xl text-ink-muted">
                            {LIST_TARGET} bonnes réponses : +{REWARDS.best}{" "}
                            cases ; {LIST_PARTIAL} ou {LIST_TARGET - 1} : +
                            {REWARDS.correct} case.
                        </p>
                    </div>
                );
            return (
                <div className="m-auto flex flex-col items-center gap-8 text-center">
                    <div className="flex items-center gap-8">
                        <h2 className="text-8xl font-bold">Mime !</h2>
                        {countdown}
                    </div>
                    <p className="text-5xl">
                        <TeamName team={team} /> mime.
                    </p>
                    <p className="text-3xl text-ink-muted">
                        Trouvé à temps : +{REWARDS.best} cases pour qui mime, +
                        {REWARDS.correct} pour qui trouve.
                    </p>
                </div>
            );
        }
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
        score: cases(position),
    }));
    return (
        <>
            <FitToHeight className="flex-1">
                <div className="flex flex-col items-center gap-10">
                    <h1 className="text-center text-7xl font-bold">
                        Classement final
                    </h1>
                    <Podium entries={entries} />
                    {room.gifts && (
                        <p className="text-3xl">
                            Chacun·e repart avec le cadeau qu&apos;il ou elle a
                            en main !
                        </p>
                    )}
                    <p className="text-2xl text-ink-muted">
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
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        null,
    );

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    const totalTurns = room.rounds * room.positions.length;

    return (
        <BoardLabels room={room} players={players}>
            {/* The board fills the screen: no site strip above it. */}
            <main
                data-no-strip={
                    (room.status !== "lobby" && room.status !== "ended") ||
                    undefined
                }
                className="flex h-dvh gap-8 overflow-hidden p-8"
            >
                {room.tv_user_id === state.userId && (
                    <div className="fixed bottom-6 left-6 z-20 max-w-xl">
                        <HostRescue
                            hostId={room.host_player_id}
                            players={players}
                            presence={presence}
                            transfer={(playerId) =>
                                transferBoardHost(room, playerId)
                            }
                        />
                    </div>
                )}
                {room.status === "lobby" ? (
                    <Lobby room={room} players={players} />
                ) : room.status === "ended" ? (
                    <Ranking room={room} />
                ) : (
                    <div className="mx-auto flex w-full max-w-8xl min-w-0 flex-col gap-3">
                        <div className="relative flex items-center justify-between gap-4">
                            <p className="text-xl text-ink-muted">
                                Partie {room.code} ~ lancer {room.turn}/
                                {totalTurns}
                            </p>
                            <GiftsDrawer room={room} players={players} />
                        </div>
                        <div className="min-h-0 flex-1">
                            <BoardTrack
                                positions={room.positions}
                                activeTeam={room.active_team}
                            >
                                <CenterPanel
                                    room={room}
                                    players={players}
                                    answers={answers}
                                    offset={offset}
                                />
                            </BoardTrack>
                        </div>
                    </div>
                )}
            </main>
        </BoardLabels>
    );
}
