"use client";

import { useId, useState, type ReactNode } from "react";
import { AnswerChipList } from "@/components/AnswerChip";
import { Button } from "@/components/Button";
import { Confetti } from "@/components/Confetti";
import { Countdown } from "@/components/Countdown";
import { FitToHeight } from "@/components/FitToHeight";
import { Podium, PODIUM_CONFETTI_DELAY_MS } from "@/components/Podium";
import { RejectedBadge } from "@/components/RejectedBadge";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { Scoreboard } from "@/components/Scoreboard";
import { TextLink } from "@/components/TextLink";
import { TvLobby } from "@/components/TvLobby";
import {
    cases,
    CHOICE_LETTERS,
    LIST_PARTIAL,
    LIST_TARGET,
    REWARDS,
    GAME_DESCRIPTIONS,
    kindOfDie,
    SPACE_LABELS,
    TEAMS,
    type CardKind,
} from "@/data/board";
import { COLUMN_LABELS, HOST_REVIEWING } from "@/data/cards";
import { useBoardRoom } from "@/hooks/useBoardRoom";
import { useRememberGame } from "@/hooks/useLastGame";
import { usePresence } from "@/hooks/usePresence";
import { useServerOffset } from "@/hooks/useServerClock";
import {
    activeSpace,
    choiceOrder,
    commonColumnMoves,
    currentCommonCard,
    commonMoves,
    currentChallenge,
    impostorOf,
    impostorVotes,
    isSingleGame,
    quizMoves,
    currentFateCard,
    currentQuiz,
    currentWhoCard,
    whoMoves,
    whoRound,
    majorityGroups,
    isFrozen,
    teamRanking,
    type ColumnMove,
} from "@/lib/boardRules";
import { transferBoardHost } from "@/lib/board";
import { countOf, plural } from "@/lib/format";
import { GAME_PATHS } from "@/lib/games";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { HostRescue } from "../tv/HostRescue";
import { BoardTrack, TeamPawn } from "./BoardTrack";
import { DieFace } from "./Die";
import {
    BoardLabels,
    gameLabel,
    roundMoves,
    TeamName,
    unitOf,
    useTeamLabel,
} from "./shared";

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
    if (isSingleGame(room)) return "Chacun pour soi.";
    if (!room.solo)
        return `Choisissez votre équipe sur votre téléphone${room.gifts ? "\net prenez le cadeau indiqué" : ""}.`;
    return room.gifts
        ? "Chacun pour soi : prenez le cadeau indiqué sur votre téléphone."
        : "Chacun pour soi : chaque personne a son propre pion.";
}

function Lobby({ room, players }: { room: BoardRoom; players: BoardPlayer[] }) {
    const hostJoined = !!room.host_player_id;
    const single = room.game !== "board";
    return (
        <TvLobby
            game={room.game}
            code={room.code}
            title={gameLabel(room)}
            hostJoined={hostJoined}
            joinHint={
                single
                    ? ` sur la page ${gameLabel(room)}.`
                    : " sur la page Plateau."
            }
        >
            {hostJoined && (
                <p className="text-2xl text-ink-muted">{lobbyHint(room)}</p>
            )}
            {players.length > 0 && (
                <section className="flex flex-col gap-4">
                    <h2 className="text-3xl font-bold">
                        {room.gifts ? "Cadeaux" : "Joueur·euse·s"}
                    </h2>
                    {single ? (
                        // No team list: after a game, everyone still has a number
                        // beyond the team names.
                        <ul className="flex flex-col gap-1 text-lg">
                            {players.map((player) => (
                                <li key={player.id}>{player.name}</li>
                            ))}
                        </ul>
                    ) : (
                        <GiftList room={room} players={players} />
                    )}
                </section>
            )}
        </TvLobby>
    );
}

// Who has voted, never for whom.
function Voters({
    players,
    answers,
}: {
    players: BoardPlayer[];
    answers: BoardAnswer[];
}) {
    return (
        <AnswerChipList
            label="Votes"
            centered
            items={players.map((player) => {
                const done = answers.some(
                    (answer) => answer.player_id === player.id,
                );
                return {
                    id: player.id,
                    done,
                    label: (
                        <>
                            {player.name}
                            <span className="sr-only">
                                {done ? " : a voté" : " : n'a pas voté"}
                            </span>
                        </>
                    ),
                };
            })}
        />
    );
}

// Most suspected first; only people who got votes.
function ImpostorVotes({
    players,
    answers,
}: {
    players: BoardPlayer[];
    answers: BoardAnswer[];
}) {
    const votes = [...impostorVotes(answers)].sort((a, b) => b[1] - a[1]);
    if (!votes.length) return null;
    return (
        <ul className="flex flex-wrap justify-center gap-x-10 text-3xl">
            {votes.map(([id, count]) => (
                <li key={id}>
                    {players.find((player) => player.id === id)?.name} :{" "}
                    {countOf(count, "vote")}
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
        <AnswerChipList
            label="Équipes"
            centered
            items={room.positions.map((_, i) => {
                const team = i + 1;
                const done = answers.some((answer) => answer.team === team);
                return {
                    id: String(team),
                    done,
                    label: (
                        <>
                            {label(team)}
                            <span className="sr-only">
                                {done ? " : a répondu" : " : réfléchit"}
                            </span>
                        </>
                    ),
                };
            })}
        />
    );
}

// The question and, while answering, its timer.
function QuestionHeader({
    room,
    offset,
    prompt,
    className,
}: {
    room: BoardRoom;
    offset: number;
    prompt: string;
    className: string;
}) {
    return (
        <div className="flex items-center justify-center gap-6">
            <h2 className={`font-bold text-balance ${className}`}>{prompt}</h2>
            {room.status === "answering" && (
                <Countdown
                    endsAt={room.round_ends_at}
                    offset={offset}
                    size="phone"
                />
            )}
        </div>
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
            <QuestionHeader
                room={room}
                offset={offset}
                prompt={question.prompt}
                className="text-5xl leading-tight"
            />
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
                            <strong>{CHOICE_LETTERS[i]}.</strong>{" "}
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
    score?: ColumnMove;
}) {
    if (score?.rejected)
        return (
            <td className="opacity-60">
                <span className="line-through">{text}</span> <RejectedBadge />
            </td>
        );
    return (
        <td>
            {text || "—"} <Points value={score?.steps ?? 0} />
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
    const columnMoves = commonColumnMoves(room, answers);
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
                    const points = columnMoves[answer.team - 1];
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
                                <Points value={steps} />{" "}
                                {plural(steps, unitOf(room))}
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
            <QuestionHeader
                room={room}
                offset={offset}
                prompt={card.prompt}
                className="text-6xl"
            />
            {reveal ? (
                <CommonResults room={room} answers={answers} />
            ) : (
                <>
                    <p className="text-3xl text-ink-muted">
                        {room.status === "grouping"
                            ? HOST_REVIEWING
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
    answers,
    offset,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    offset: number;
}) {
    const card = currentWhoCard(room);
    if (!card) return null;
    const reveal = room.status === "reveal";
    return (
        <>
            <QuestionHeader
                room={room}
                offset={offset}
                prompt={card.prompt}
                className="text-6xl"
            />
            {reveal ? (
                <WhoResults room={room} answers={answers} />
            ) : (
                <>
                    <p className="text-3xl text-ink-muted">
                        Désignez le ou la plus susceptible et le ou la moins
                        susceptible : votez comme la majorité.
                    </p>
                    <AnsweredTeams room={room} answers={answers} />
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
                            {round[column].map((group) => {
                                const top = majorityGroups(
                                    round[column],
                                ).includes(group);
                                return (
                                    <li key={group.key}>
                                        <strong
                                            className={top ? "text-accent" : ""}
                                        >
                                            {group.label}
                                        </strong>{" "}
                                        <span className="text-ink-muted">
                                            (
                                            {countOf(
                                                group.playerIds.length,
                                                "vote",
                                            )}
                                            {top && ", en tête"})
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                ))}
            </div>
            <ul className="flex flex-wrap justify-center gap-x-10 gap-y-2 text-3xl">
                {room.positions.map((_, i) => (
                    <li key={i}>
                        <TeamName team={i + 1} /> <Points value={moves[i]} />{" "}
                        {plural(moves[i], unitOf(room))}
                    </li>
                ))}
            </ul>
            <p className="text-2xl text-ink-muted">
                1 case par colonne où l&apos;on a voté pour le prénom en tête
            </p>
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
    const result = room.challenge_result ?? 0;
    const moves = roundMoves(room, answers, players);
    const winners = moves
        .map((steps, i) => ({ team: i + 1, steps }))
        .filter(({ steps }) => steps > 0);
    let title: string | undefined;
    let outcome: ReactNode;
    if (space === "impostor") {
        const card = currentChallenge(room, "impostor");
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
        // The team is named on the line below, with its cases.
        outcome = countOf(result, "bonne réponse", "bonnes réponses");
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
            {space === "impostor" && (
                <ImpostorVotes players={players} answers={answers} />
            )}
            {winners.length > 0 ? (
                <ul className="flex flex-wrap justify-center gap-x-10 text-4xl">
                    {winners.map(({ team, steps }) => (
                        <li key={team}>
                            <TeamName team={team} /> <Points value={steps} />{" "}
                            {plural(steps, unitOf(room))}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-3xl text-ink-muted">
                    {isSingleGame(room)
                        ? "Personne ne marque cette fois."
                        : "Personne n'avance cette fois."}
                </p>
            )}
        </div>
    );
}

// What each face of the die plays.
function DieLegend({ excluded }: { excluded: CardKind[] }) {
    return (
        <ol
            aria-label="Faces du dé"
            className="grid grid-cols-3 gap-x-10 gap-y-3 text-3xl"
        >
            {[1, 2, 3, 4, 5, 6].map((face) => (
                <li key={face} className="flex items-center gap-3">
                    <span className="size-12 shrink-0 [&>svg]:size-full">
                        <DieFace value={face} />
                    </span>
                    <span className="sr-only">{face} :</span>
                    {SPACE_LABELS[kindOfDie(face, excluded)]}
                </li>
            ))}
        </ol>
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
    const single = isSingleGame(room);
    const best = `+${countOf(REWARDS.best, unitOf(room))}`;
    const correct = `+${countOf(REWARDS.correct, unitOf(room))}`;

    switch (room.status) {
        case "rolling":
            return (
                <div className="m-auto flex flex-col items-center gap-8 text-center">
                    <p className="text-6xl font-bold">
                        Au tour de <TeamName team={team} /> :
                        <br />
                        lancez le dé !
                    </p>
                    <DieLegend excluded={room.excluded_kinds} />
                </div>
            );
        case "landed":
            if (single)
                return (
                    <p className="m-auto text-center text-6xl font-bold">
                        {space === "mime" || space === "list" ? (
                            <>
                                Au tour de <TeamName team={team} /> !
                            </>
                        ) : (
                            `Carte ${room.round + 1} : préparez-vous !`
                        )}
                    </p>
                );
            return (
                <div className="m-auto flex flex-col items-center gap-4 text-center">
                    <p className="font-display text-9xl text-accent">
                        {room.die}
                    </p>
                    <p className="text-5xl">
                        <TeamName team={team} /> joue à{" "}
                        <strong>{space ? SPACE_LABELS[space] : ""}</strong>
                    </p>
                    {space && space !== "fate" && (
                        <p className="text-4xl text-balance">
                            Le but : {GAME_DESCRIPTIONS[space]}.
                        </p>
                    )}
                    <p className="text-3xl text-ink-muted">
                        {space === "mime"
                            ? "Lancez le chrono sur votre téléphone quand tout le monde est prêt."
                            : "Tirez la carte sur votre téléphone quand tout le monde est prêt."}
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
                    <WhoPanel room={room} answers={answers} offset={offset} />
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
                            votez sur votre téléphone pour démasquer
                            l&apos;imposteur·ice.
                        </p>
                        <Voters players={players} answers={answers} />
                        <p className="text-3xl text-ink-muted">
                            {single
                                ? `Démasqué·e avec le plus de votes, sans égalité : ${correct} pour chacun·e des autres ; sinon ${best} pour l'imposteur·ice.`
                                : `Démasqué avec le plus de votes, sans égalité : ${correct} pour les autres équipes ; sinon ${best} pour son équipe.`}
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
                            {LIST_TARGET} bonnes réponses : {best} ;{" "}
                            {LIST_PARTIAL} ou {LIST_TARGET - 1} : {correct}.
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
                        Trouvé à temps : {best} pour qui mime, {correct} pour
                        qui trouve.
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
        score: countOf(position, unitOf(room)),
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
                    <TextLink href={GAME_PATHS[room.game].home}>
                        Quitter la partie
                    </TextLink>
                </div>
            </FitToHeight>
            <Confetti delayMs={PODIUM_CONFETTI_DELAY_MS} />
        </>
    );
}

// Without the board: the card in the middle, the points of everyone beside it.
function SingleGameScreen({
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
    const moves =
        room.status === "reveal" ? roundMoves(room, answers, players) : [];
    const scored = players.flatMap((player) =>
        player.team
            ? [{ ...player, score: room.positions[player.team - 1] ?? 0 }]
            : [],
    );
    const roundPoints = Object.fromEntries(
        scored.map((player) => [player.id, moves[(player.team ?? 0) - 1] ?? 0]),
    );
    const card = room.status === "landed" ? room.round + 1 : room.round;
    return (
        <div className="mx-auto flex w-full max-w-8xl min-w-0 flex-col gap-3">
            <p className="text-xl text-ink-muted">
                {gameLabel(room)} ~ partie {room.code} ~ carte {card}/
                {room.deck.length}
            </p>
            <div className="grid min-h-0 flex-1 grid-cols-[1fr_22rem] gap-8">
                <div className="flex min-h-0 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl surface p-6 text-center">
                    <CenterPanel
                        room={room}
                        players={players}
                        answers={answers}
                        offset={offset}
                    />
                </div>
                <aside
                    aria-label="Classement"
                    className="min-h-0 overflow-y-auto"
                >
                    <Scoreboard
                        players={scored}
                        roundPoints={roundPoints}
                        size="tv"
                    />
                </aside>
            </div>
        </div>
    );
}

export function BoardTvScreen({ code }: { code: string }) {
    const state = useBoardRoom(code);
    const offset = useServerOffset();
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        null,
    );
    useRememberGame(
        state.status === "ready" ? state.room.game : "board",
        "tv",
        code,
        state.status === "ready",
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
                ) : isSingleGame(room) ? (
                    <SingleGameScreen
                        room={room}
                        players={players}
                        answers={answers}
                        offset={offset}
                    />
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
                                excludedKinds={room.excluded_kinds}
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
