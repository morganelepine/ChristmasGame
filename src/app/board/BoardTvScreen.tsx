"use client";

import { useId, useState } from "react";
import { AnswerChipList } from "@/components/AnswerChip";
import { Button } from "@/components/Button";
import { Confetti } from "@/components/Confetti";
import { Countdown, TickingContext } from "@/components/Countdown";
import { SoundToggle } from "@/components/SoundToggle";
import { FitToHeight } from "@/components/FitToHeight";
import { Podium, PODIUM_CONFETTI_DELAY_MS } from "@/components/Podium";
import { RejectedBadge } from "@/components/RejectedBadge";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { TextLink } from "@/components/TextLink";
import { TvLobby } from "@/components/TvLobby";
import {
    cases,
    GAME_DESCRIPTIONS,
    kindOfDie,
    SACK_SIZE,
    SPACE_LABELS,
    streakTarget,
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
    commonColumnMoves,
    currentCommonCard,
    commonMoves,
    currentChallenge,
    isSingleGame,
    currentFateCard,
    currentQuiz,
    currentWhoCard,
    giftMoves,
    fateReason,
    voteCards,
    streakTeam,
    whoMoves,
    whoRound,
    majorityGroups,
    teamRanking,
    type ColumnMove,
} from "@/lib/boardRules";
import { transferBoardHost } from "@/lib/board";
import { answeredIds } from "@/lib/answered";
import { countOf, plural } from "@/lib/format";
import { COLUMNS } from "@/lib/scoring";
import { GAME_PATHS, roomPath } from "@/lib/games";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { HostRescue } from "@/components/HostRescue";
import { BoardTrack, TeamPawn } from "./BoardTrack";
import {
    ChallengeOutcome,
    challengeScoring,
    Points,
    QuizChoices,
} from "./Results";
import { DieFace } from "./Die";
import {
    BoardLabels,
    FATE_REASONS,
    gameLabel,
    StreakReward,
    SwapNames,
    TeamName,
    unitOf,
    useTeamLabel,
} from "./shared";

function GiftList({
    room,
    players,
    className = "flex flex-col",
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    className?: string;
}) {
    const teams = TEAMS.map((_, i) => i + 1).filter((team) =>
        players.some((player) => player.team === team),
    );
    const unplaced = players.filter((player) => !player.team);
    return (
        <div className={`gap-4 ${className}`}>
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
        <TvLobby
            game={room.game}
            code={room.code}
            title={gameLabel(room)}
            hostJoined={hostJoined}
            joinHint=" sur la page Plateau."
        >
            {hostJoined && (
                <p className="text-2xl text-ink-muted">{lobbyHint(room)}</p>
            )}
            {players.length > 0 && (
                <section className="flex min-h-0 flex-col gap-4">
                    <h2 className="text-3xl font-bold">
                        {room.gifts ? "Cadeaux" : "Joueur·euse·s"}
                    </h2>
                    <FitToHeight>
                        <GiftList
                            room={room}
                            players={players}
                            className={
                                room.solo ? undefined : "grid grid-cols-2"
                            }
                        />
                    </FitToHeight>
                </section>
            )}
        </TvLobby>
    );
}

// Who has voted, never for whom.
function Voters({
    players,
    voted,
}: {
    players: BoardPlayer[];
    voted: ReadonlySet<string>;
}) {
    return (
        <AnswerChipList
            label="Votes"
            centered
            items={players.map((player) => {
                const done = voted.has(player.id);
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
    return (
        <>
            <QuestionHeader
                room={room}
                offset={offset}
                prompt={question.prompt}
                className="text-5xl leading-tight"
            />
            <QuizChoices room={room} answers={answers} size="tv" />
            {room.status !== "reveal" && (
                <AnsweredTeams room={room} answers={answers} />
            )}
        </>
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
                <FitToHeight className="w-full">
                    <div className="flex justify-center">
                        <CommonResults room={room} answers={answers} />
                    </div>
                </FitToHeight>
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
                <FitToHeight className="w-full">
                    <WhoResults room={room} answers={answers} />
                </FitToHeight>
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
                {COLUMNS.map((column) => (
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

// Rolls since the last Coup du sort: one comes out when the sack is full.
function Sack({ filled }: { filled: number }) {
    return (
        <p className="flex items-center gap-2 text-xl text-ink-muted">
            Hotte
            <span className="sr-only">
                {" "}
                : {filled} sur {SACK_SIZE}
            </span>
            {Array.from({ length: SACK_SIZE }, (_, i) => (
                <span
                    key={i}
                    aria-hidden
                    className={`size-5 rounded-full border-2 border-red ${i < filled ? "bg-red" : ""}`}
                />
            ))}
        </p>
    );
}

// Who swaps with whom and takes which gift: once the card is applied, and before for the
// cards left to chance or to the ranking.
function GiftMoves({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const moves = giftMoves(room, players);
    if (!moves) return null;
    return (
        <>
            {room.gift_moves.length > 0 && (
                <div className="pop-in text-5xl font-bold text-balance">
                    <SwapNames moves={moves} />
                </div>
            )}
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-1 text-2xl">
                {moves.map(({ player, gift }) => (
                    <li key={player.id}>
                        {player.name} prend le <strong>n° {gift}</strong>
                    </li>
                ))}
            </ul>
        </>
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
    const reason = fate && fateReason(room, players.length);
    const rewarded = streakTeam(room.streaks);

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
                    <ChallengeOutcome
                        room={room}
                        answers={answers}
                        players={players}
                        size="tv"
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
                    {reason && (
                        <p className="text-3xl">{FATE_REASONS[reason]}</p>
                    )}
                    <h2 className="text-6xl font-bold">{fate.title}</h2>
                    <p className="text-4xl">{fate.text}</p>
                    <GiftMoves room={room} players={players} />
                </div>
            ) : null;
        case "vote":
            return (
                <div className="m-auto flex flex-col items-center gap-6 text-center">
                    <h2 className="text-6xl font-bold">
                        Votez pour un Coup du sort !
                    </h2>
                    <ul className="grid grid-cols-2 gap-6">
                        {voteCards(room, players.length).map((card) => (
                            <li
                                key={card.id}
                                className="flex max-w-md flex-col gap-3 rounded-2xl bg-red p-6 text-white"
                            >
                                <h3 className="text-4xl font-bold">
                                    {card.title}
                                </h3>
                                <p className="text-2xl">{card.text}</p>
                            </li>
                        ))}
                    </ul>
                    <Voters
                        players={players}
                        voted={
                            new Set(
                                players
                                    .filter((player) => player.vote !== null)
                                    .map((player) => player.id),
                            )
                        }
                    />
                </div>
            );
        case "streak":
            return rewarded || room.gift_moves.length ? (
                <div className="m-auto flex max-w-3xl flex-col items-center gap-6 rounded-2xl bg-red p-10 text-center text-white">
                    <h2 className="text-6xl font-bold">
                        {streakTarget(room.positions.length)} jeux gagnés de
                        suite !
                    </h2>
                    {rewarded && !room.gift_moves.length && (
                        <p className="text-4xl">
                            <StreakReward
                                team={rewarded}
                                playerCount={players.length}
                            />
                        </p>
                    )}
                    <GiftMoves room={room} players={players} />
                </div>
            ) : null;
        case "challenge": {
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
                        <Voters
                            players={players}
                            voted={answeredIds(answers)}
                        />
                        <p className="text-3xl text-ink-muted">
                            {challengeScoring(room)}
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
                            {challengeScoring(room)}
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
                        {challengeScoring(room)}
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

export function BoardTvScreen({ code }: { code: string }) {
    const state = useBoardRoom(code);
    const offset = useServerOffset();
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        null,
    );
    const [ticking, setTicking] = useState(true);
    useRememberGame(
        state.status === "ready" ? state.room.game : "board",
        "tv",
        code,
        state.status === "ready",
    );

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    // The games played alone have no shared screen: only reached with an old link.
    if (isSingleGame(room))
        return (
            <main className="m-auto flex flex-col items-center gap-6 p-8 text-center">
                <p className="text-4xl text-balance">
                    {gameLabel(room)} se joue sur les téléphones, sans écran
                    partagé.
                </p>
                <TextLink href={roomPath(room.game, "play", room.code)}>
                    Rejoindre la partie {room.code}
                </TextLink>
            </main>
        );
    const totalTurns = room.rounds * room.positions.length;

    return (
        <BoardLabels room={room} players={players}>
            <TickingContext value={ticking}>
                <SoundToggle enabled={ticking} onChange={setTicking} />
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
                                {!room.excluded_kinds.includes("fate") && (
                                    <Sack filled={room.sack} />
                                )}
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
            </TickingContext>
        </BoardLabels>
    );
}
