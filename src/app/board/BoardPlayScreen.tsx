"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Countdown } from "@/components/Countdown";
import { unlockAudioOnFirstGesture } from "@/lib/sound";
import { EndGameButton } from "@/components/EndGameButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { GameOver } from "@/components/GameOver";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { ChoiceField, nameOptions } from "@/components/ChoiceField";
import { JoinNameForm } from "@/components/JoinNameForm";
import { LockedAnswers } from "@/components/LockedAnswers";
import { TextField } from "@/components/TextField";
import {
    cases,
    CHOICE_LETTERS,
    LIST_TARGET,
    REWARDS,
    SPACE_LABELS,
    TEAMS,
    type GameKind,
} from "@/data/board";
import { COLUMN_LABELS, HOST_REVIEWING } from "@/data/cards";
import { useAction, type Run } from "@/hooks/useAction";
import { CLOSE_DELAY_MS, useAutoClose } from "@/hooks/useAutoClose";
import { useBoardRoom } from "@/hooks/useBoardRoom";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import { useRememberGame } from "@/hooks/useLastGame";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import { usePresence, type Presence } from "@/hooks/usePresence";
import { myPlayer } from "@/hooks/useRealtimeRoom";
import { GiveHostRole } from "@/components/HostCandidates";
import { HostRescue } from "@/components/HostRescue";
import { PhoneLobby } from "@/components/PhoneLobby";
import { PlayerChips } from "@/components/PlayerChips";
import { Scoreboard } from "@/components/Scoreboard";
import { DieFace, RollingDie } from "./Die";
import { useServerOffset } from "@/hooks/useServerClock";
import {
    chooseTeam,
    closeBoardAnswers,
    advancePawns,
    drawCard,
    endBoardGame,
    joinBoardRoom,
    nextTurn,
    restartBoardGame,
    showBoardScores,
    revealImpostor,
    showChallengeResult,
    voteImpostor,
    rollDie,
    startBoardGame,
    submitBoardAnswer,
    updateBoardReview,
    takeBoardHost,
    transferBoardHost,
} from "@/lib/board";
import {
    activeSpace,
    addMoves,
    landsOnFate,
    cardIdsOf,
    choiceOrder,
    currentCommonCard,
    currentFateCard,
    currentChallenge,
    impostorOf,
    currentQuiz,
    currentWhoCard,
    everyoneAnswered,
    everyoneVoted,
    isSingleGame,
    nextChallenge,
    teamAnswers,
    teamRanking,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { countOf } from "@/lib/format";
import { drawDeck } from "@/lib/random";
import { GAME_PATHS } from "@/lib/games";
import {
    BoardHostSetupForm,
    BoardSettingsFields,
    PANEL_CLASS,
    saveBoardSettings,
    saveSingleGameSettings,
    singleGameSettings,
    SingleGameSettingsFields,
} from "./BoardSettings";
import { ReviewPanel } from "../play/ReviewPanel";
import { FateControls } from "./FateControls";
import {
    ChallengeOutcome,
    challengeScoring,
    QuizChoices,
    singleGameScores,
} from "./Results";
import { BoardLabels, roundMoves, TeamName, unitOf } from "./shared";

// Without the board, long enough to see that a new card is coming.
const QUESTION_DELAY_MS = 3000;

function MyMoves({ room, steps }: { room: BoardRoom; steps: number }) {
    const { solo } = room;
    if (isSingleGame(room))
        return steps === 0 ? (
            <>Vous ne marquez pas cette fois.</>
        ) : (
            <>
                Vous marquez{" "}
                <strong className="text-accent">
                    {countOf(steps, "point")}
                </strong>
                .
            </>
        );
    if (steps === 0)
        return solo ? (
            <>Vous n&apos;avancez pas cette fois.</>
        ) : (
            <>Votre équipe n&apos;avance pas cette fois.</>
        );
    return (
        <>
            {solo ? "Vous avancez de" : "Votre équipe avance de"}{" "}
            <strong className="text-accent">{cases(steps)}</strong>.
        </>
    );
}

// Without the board, what the TV shows on the board: the card's results, then the ranking.
function SingleGameResults({
    room,
    players,
    answers,
    me,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    me: BoardPlayer;
}) {
    const question = activeSpace(room) === "quiz" ? currentQuiz(room) : null;
    const { scored, roundPoints } = singleGameScores(room, answers, players);
    return (
        <>
            {question ? (
                <div className="flex flex-col gap-3">
                    <h2 className="text-2xl font-bold text-balance">
                        {question.prompt}
                    </h2>
                    <QuizChoices room={room} answers={answers} size="phone" />
                </div>
            ) : (
                <ChallengeOutcome
                    room={room}
                    answers={answers}
                    players={players}
                    size="phone"
                />
            )}
            <Scoreboard
                players={scored}
                roundPoints={roundPoints}
                highlightId={me.id}
                title="Classement"
            />
        </>
    );
}

// The mime team already sees its scene: only the timer is left to start. Without the
// board, everyone knows the game: drawing the card just starts the person's timer.
const drawLabel = (space: GameKind, single: boolean) =>
    space === "mime" || single ? "Lancer le chrono" : "Tirer la carte";

// Without the board, Mime and Cite 5 are played in turn: the person starts their own timer.
const playedInTurn = (space: GameKind | null) =>
    space === "mime" || space === "list";

// Only the miming team's phones show the scene to act out.
function MimeCard({ text, solo }: { text: string; solo: boolean }) {
    return (
        <div className="flex flex-col gap-2 rounded-2xl bg-olive p-5 text-ink">
            <p>{solo ? "À toi de mimer :" : "À votre équipe de mimer :"}</p>
            <h1 className="text-2xl font-bold text-balance">{text}</h1>
            <p>
                Sans parler et sans utiliser ce qu&apos;il y a autour de toi.
                {!solo && " Une seule personne de l'équipe mime."}
            </p>
        </div>
    );
}

// The host gives the result of a Mime or Cite 5, then the TV shows it.
function ChallengeResultPicker({
    room,
    legend,
    options,
    grid = false,
    run,
    busy,
}: {
    room: BoardRoom;
    legend: string;
    options: { result: number; label: ReactNode }[];
    grid?: boolean;
    run: Run;
    busy: boolean;
}) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">{legend}</legend>
            <div
                className={
                    grid ? "grid grid-cols-3 gap-2" : "flex flex-col gap-2"
                }
            >
                {options.map(({ result, label }) => (
                    <Button
                        key={result}
                        variant="secondary"
                        pending={busy}
                        onClick={() =>
                            void run(() => showChallengeResult(room, result))
                        }
                    >
                        {label}
                    </Button>
                ))}
            </div>
        </fieldset>
    );
}

function ChallengeResult({
    room,
    run,
    busy,
}: {
    room: BoardRoom;
    run: Run;
    busy: boolean;
}) {
    const space = activeSpace(room);
    if (space === "list")
        return (
            <ChallengeResultPicker
                room={room}
                legend="Combien de bonnes réponses ?"
                options={Array.from({ length: LIST_TARGET + 1 }, (_, i) => ({
                    result: i,
                    label: i,
                }))}
                grid
                run={run}
                busy={busy}
            />
        );
    // Mime: the team that found it, 0 for nobody.
    const finders = room.positions
        .map((_, i) => i + 1)
        .filter((team) => team !== room.active_team);
    return (
        <ChallengeResultPicker
            room={room}
            legend="Qui a trouvé ?"
            options={[
                ...finders.map((team) => ({
                    result: team,
                    label: <TeamName team={team} />,
                })),
                { result: 0, label: "Personne n'a trouvé à temps" },
            ]}
            run={run}
            busy={busy}
        />
    );
}

// Same screen for everyone: the impostor only differs by the word, and does not know it.
function ImpostorWord({
    room,
    me,
    players,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    players: BoardPlayer[];
}) {
    const card = currentChallenge(room, "impostor");
    if (!card) return null;
    const word =
        impostorOf(room, players)?.id === me.id ? card.decoy : card.text;
    return (
        <div className="flex flex-col gap-2 rounded-2xl bg-red p-5 text-white">
            <p>Votre mot :</p>
            <h1 className="text-3xl font-bold text-balance">{word}</h1>
            <p>
                Ne le montrez à personne. L&apos;un·e d&apos;entre vous a un
                autre mot sans le savoir&nbsp;: c&apos;est l&apos;imposteur·ice.
            </p>
        </div>
    );
}

// Everyone votes, the impostor too: not voting would give them away.
function ImpostorVote({
    room,
    me,
    players,
    answers,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    run: Run;
    busy: boolean;
}) {
    const [suspect, setSuspect] = useState("");
    const mine = answers.find((answer) => answer.player_id === me.id);
    if (mine) {
        const name = players.find((p) => p.id === mine.suspect)?.name;
        return (
            <div className="flex flex-col gap-2 rounded-2xl surface p-5">
                <p className="font-semibold text-accent">Vote enregistré</p>
                <p>
                    Vous soupçonnez <strong>{name ?? "—"}</strong>.
                </p>
            </div>
        );
    }
    const options = players
        .filter((player) => player.id !== me.id)
        .sort((a, b) => a.name.localeCompare(b.name, "fr"))
        .map((player) => ({ value: player.id, label: player.name }));
    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => voteImpostor(room, me, suspect));
    };
    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <ChoiceField
                label="Qui est l'imposteur·ice ?"
                hint="Votez quand tout le monde a donné son mot. Le vote est définitif."
                value={suspect}
                options={options}
                onChange={setSuspect}
            />
            <Button type="submit" pending={busy} disabled={!suspect}>
                {busy ? "Envoi…" : "Valider mon vote"}
            </Button>
        </form>
    );
}

function JoinForm({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const action = useAction();
    if (room.status !== "lobby")
        return <p className="text-xl">Cette partie a déjà commencé.</p>;
    // The first person to sign up becomes the host and sets the game up.
    if (room.host_player_id === null)
        return <BoardHostSetupForm room={room} players={players} />;
    return (
        <JoinNameForm
            code={room.code}
            taken={players.map((player) => player.name)}
            join={(name) => joinBoardRoom(room.id, name)}
            action={action}
        />
    );
}

// Teams already chosen, plus the first free one to start a new team.
function shownTeams(players: BoardPlayer[]): number[] {
    const used = new Set(
        players.flatMap((player) => (player.team ? [player.team] : [])),
    );
    const free = TEAMS.map((_, i) => i + 1).find((team) => !used.has(team));
    return [...used, ...(free ? [free] : [])].sort((a, b) => a - b);
}

function TeamPicker({
    room,
    me,
    players,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    players: BoardPlayer[];
    run: Run;
    busy: boolean;
}) {
    const shown = shownTeams(players);
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-xl font-semibold">Votre équipe</legend>
            {shown.map((team) => {
                const { name } = TEAMS[team - 1];
                const members = players
                    .filter((player) => player.team === team)
                    .map((player) => player.name);
                const mine = me.team === team;
                return (
                    <Button
                        key={name}
                        variant={mine ? "primary" : "secondary"}
                        pending={busy}
                        aria-pressed={mine}
                        onClick={() => void run(() => chooseTeam(room, team))}
                        className="text-left"
                    >
                        {name}
                        {members.length > 0 && (
                            <span className="block text-sm font-normal">
                                {members.join(", ")}
                            </span>
                        )}
                    </Button>
                );
            })}
        </fieldset>
    );
}

function QuizForm({
    room,
    me,
    answers,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    answers: BoardAnswer[];
    run: Run;
    busy: boolean;
}) {
    const question = currentQuiz(room);
    const ours = answers.find((answer) => answer.team === me.team);
    if (!question) return null;
    return (
        <div className="flex flex-col gap-3">
            <h1 className="text-2xl font-bold text-balance">
                {question.prompt}
            </h1>
            {choiceOrder(room).map((choice, i) => (
                <Button
                    key={choice}
                    variant={ours?.choice === choice ? "primary" : "secondary"}
                    pending={busy}
                    disabled={!!ours && ours.choice !== choice}
                    aria-pressed={ours?.choice === choice}
                    onClick={() =>
                        ours ||
                        void run(() => submitBoardAnswer(room, me, { choice }))
                    }
                    className="text-left"
                >
                    {CHOICE_LETTERS[i]}. {question.choices[choice]}
                </Button>
            ))}
            <p className="text-sm text-ink-muted">
                {ours
                    ? room.solo
                        ? "Réponse verrouillée."
                        : "Réponse de l'équipe verrouillée."
                    : room.solo
                      ? `Une seule réponse, la plus rapide gagne ${countOf(REWARDS.best, unitOf(room))}.`
                      : `Une seule réponse par équipe, la plus rapide gagne ${countOf(REWARDS.best, unitOf(room))}.`}
            </p>
        </div>
    );
}

function CommonForm({
    room,
    me,
    answers,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    answers: BoardAnswer[];
    run: Run;
    busy: boolean;
}) {
    const [most, setMost] = useState("");
    const [least, setLeast] = useState("");
    const card = currentCommonCard(room);
    const ours = answers.find((answer) => answer.team === me.team);
    if (!card) return null;
    const labels = COLUMN_LABELS.common;

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => submitBoardAnswer(room, me, { most, least }));
    };

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold text-balance">{card.prompt}</h1>
            {ours ? (
                <LockedAnswers
                    title={
                        room.solo
                            ? "Réponses verrouillées"
                            : "Réponses de l'équipe verrouillées"
                    }
                    labels={labels}
                    answer={ours}
                />
            ) : (
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <TextField
                        label={labels.most.title}
                        hint={labels.most.hint}
                        value={most}
                        onChange={(event) => setMost(event.target.value)}
                        maxLength={60}
                    />
                    <TextField
                        label={labels.least.title}
                        hint={labels.least.hint}
                        value={least}
                        onChange={(event) => setLeast(event.target.value)}
                        maxLength={60}
                    />
                    <Button type="submit" pending={busy}>
                        {busy
                            ? "Envoi…"
                            : room.solo
                              ? "Valider mes réponses"
                              : "Valider pour l'équipe"}
                    </Button>
                    <p className="text-sm text-ink-muted">
                        {room.solo
                            ? "Une fois validées, les réponses sont définitives."
                            : "Mettez-vous d'accord : une seule réponse par équipe, définitive."}
                    </p>
                </form>
            )}
        </div>
    );
}

function WhoForm({
    room,
    me,
    players,
    answers,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    run: Run;
    busy: boolean;
}) {
    const [most, setMost] = useState("");
    const [least, setLeast] = useState("");
    const card = currentWhoCard(room);
    const ours = answers.find((answer) => answer.team === me.team);
    if (!card) return null;
    const labels = COLUMN_LABELS.who;
    const options = nameOptions(players);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => submitBoardAnswer(room, me, { most, least }));
    };

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold text-balance">{card.prompt}</h1>
            {ours ? (
                <LockedAnswers
                    title={
                        room.solo
                            ? "Vote enregistré"
                            : "Vote de l'équipe enregistré"
                    }
                    labels={labels}
                    answer={ours}
                />
            ) : (
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                    <ChoiceField
                        label={labels.most.title}
                        hint={labels.most.hint}
                        value={most}
                        options={options}
                        onChange={setMost}
                    />
                    <ChoiceField
                        label={labels.least.title}
                        hint={labels.least.hint}
                        value={least}
                        options={options}
                        onChange={setLeast}
                    />
                    <Button
                        type="submit"
                        pending={busy}
                        disabled={!most || !least}
                    >
                        {busy
                            ? "Envoi…"
                            : room.solo
                              ? "Valider mon vote"
                              : "Valider pour l'équipe"}
                    </Button>
                    <p className="text-sm text-center text-ink-muted">
                        {room.solo
                            ? "Le vote est définitif."
                            : "Mettez-vous d'accord : un seul vote par équipe, définitif."}
                    </p>
                </form>
            )}
        </div>
    );
}

function HostControls({
    room,
    players,
    answers,
    offset,
    presence,
    myTurn,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    offset: number;
    presence: Presence;
    myTurn: boolean;
}) {
    // Own error message, under these buttons: the one above them is out of sight from here.
    const { run, busy, error } = useAction();
    const space = activeSpace(room);
    const { played, markPlayed } = usePlayedCards();
    const singleRoom =
        room.game === "board" ? null : { ...room, game: room.game };
    // Remembered so a later game can avoid repeats (as in the card games).
    const playing =
        room.status === "answering" || room.status === "mime"
            ? room.question_id
            : null;
    useEffect(() => {
        if (playing) markPlayed(playing);
    }, [playing, markPlayed]);

    // Only the host's phone closes the answers here (the TV does not control the board).
    useAutoClose(
        room,
        everyoneAnswered(room, players, answers, presence.isAbsent),
        offset,
        closeBoardAnswers,
    );

    // As soon as every phone still here has voted.
    const allVoted =
        room.status === "mime" &&
        space === "impostor" &&
        everyoneVoted(players, answers, presence.isAbsent);
    useEffect(() => {
        if (!allVoted) return;
        const timer = setTimeout(
            () => void revealImpostor(room, players, answers).catch(() => {}),
            CLOSE_DELAY_MS,
        );
        return () => clearTimeout(timer);
    }, [allVoted, room, players, answers]);

    // Without the board, cards start on their own: everyone already knows the game.
    // In Mime and Cite 5, the person whose turn it is starts it when ready.
    useEffect(() => {
        if (room.status !== "landed" || room.game === "board") return;
        const { game } = room;
        if (playedInTurn(game)) return;
        const timer = setTimeout(
            () => void run(() => drawCard(room, game)),
            QUESTION_DELAY_MS,
        );
        return () => clearTimeout(timer);
    }, [room, run]);

    const moves =
        room.status === "reveal" ? roundMoves(room, answers, players) : [];
    const anyMove = moves.some((steps) => steps > 0);
    const positions = addMoves(room.positions, moves);
    const toFate = !singleRoom && landsOnFate(room, positions);

    return (
        <section className="flex flex-col gap-3 border-t border-ink/15 pt-5">
            <h2 className="text-lg font-semibold text-accent">
                Vous êtes l&apos;hôte·sse
            </h2>
            {room.status === "lobby" && (
                <>
                    <div className={PANEL_CLASS}>
                        {!singleRoom ? (
                            <BoardSettingsFields
                                value={{
                                    solo: room.solo,
                                    gifts: room.gifts,
                                    excluded_kinds: room.excluded_kinds,
                                    rounds: room.rounds,
                                    seconds: room.timer_seconds,
                                }}
                                onChange={(change) =>
                                    void run(() =>
                                        saveBoardSettings(room, change),
                                    )
                                }
                                busy={busy}
                            />
                        ) : (
                            <SingleGameSettingsFields
                                game={singleRoom.game}
                                value={singleGameSettings(singleRoom)}
                                onChange={(change) =>
                                    void run(() =>
                                        saveSingleGameSettings(
                                            singleRoom,
                                            change,
                                            played,
                                        ),
                                    )
                                }
                                busy={busy}
                            />
                        )}
                    </div>
                    <Button
                        pending={busy}
                        onClick={() =>
                            void run(() =>
                                startBoardGame(
                                    room,
                                    players.length,
                                    new Set(Object.keys(played)),
                                ),
                            )
                        }
                    >
                        Lancer la partie
                    </Button>
                </>
            )}
            {/* Otherwise a team whose phones are all gone would block the game. */}
            {room.status === "rolling" && !myTurn && (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() => void run(() => rollDie(room))}
                >
                    Lancer le dé pour <TeamName team={room.active_team ?? 1} />
                </Button>
            )}
            {/* The team (or person) draws its own card; the host can do it for them. */}
            {room.status === "landed" &&
                space &&
                space !== "fate" &&
                (!singleRoom || playedInTurn(space)) &&
                !myTurn && (
                    <Button
                        variant="secondary"
                        pending={busy}
                        onClick={() => void run(() => drawCard(room, space))}
                    >
                        {drawLabel(space, !!singleRoom)} pour{" "}
                        <TeamName team={room.active_team ?? 1} />
                    </Button>
                )}
            {room.status === "answering" && (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() => void run(() => closeBoardAnswers(room))}
                >
                    Arrêter et voir les réponses
                </Button>
            )}
            {room.status === "grouping" && (
                <>
                    <ReviewPanel
                        review={room}
                        onChange={(review) => updateBoardReview(room, review)}
                        answers={teamAnswers(answers)}
                        run={run}
                        busy={busy}
                    />
                    <Button
                        pending={busy}
                        onClick={() => void run(() => showBoardScores(room))}
                    >
                        Afficher les scores
                    </Button>
                </>
            )}
            {room.status === "reveal" && (
                <Button
                    pending={busy}
                    onClick={() =>
                        void run(() =>
                            singleRoom || !anyMove
                                ? nextTurn(room, anyMove ? positions : null)
                                : advancePawns(room, positions, players.length),
                        )
                    }
                >
                    {isSingleGame(room)
                        ? room.round < room.deck.length
                            ? "Carte suivante"
                            : "Voir le classement final"
                        : toFate
                          ? "Avancer les pions"
                          : anyMove
                            ? "Avancer les pions et passer au tour suivant"
                            : "Tour suivant"}
                </Button>
            )}
            {room.status === "mime" &&
                (space === "impostor" ? (
                    <Button
                        variant="secondary"
                        pending={busy}
                        onClick={() =>
                            void run(() =>
                                revealImpostor(room, players, answers),
                            )
                        }
                    >
                        Arrêter le vote et voir le résultat
                    </Button>
                ) : (
                    <ChallengeResult room={room} run={run} busy={busy} />
                ))}
            {room.status === "fate" && (
                <FateControls
                    key={room.turn}
                    room={room}
                    players={players}
                    run={run}
                    busy={busy}
                />
            )}
            {room.status !== "lobby" && (
                <EndGameButton
                    busy={busy}
                    onEnd={() => void run(() => endBoardGame(room))}
                />
            )}
            <GiveHostRole
                players={players.filter(
                    (player) => player.id !== room.host_player_id,
                )}
                busy={busy}
                onGive={(playerId) =>
                    void run(() => transferBoardHost(room, playerId))
                }
            />
            <ErrorMessage message={error} />
        </section>
    );
}

export function BoardPlayScreen({ code }: { code: string }) {
    const state = useBoardRoom(code);
    const offset = useServerOffset();
    const { run, busy, error } = useAction();
    const { played } = usePlayedCards();
    const me = myPlayer(state);
    // Announced so the TV can offer the host role to someone else if the host leaves,
    // and read by the host's phone to stop waiting for absent people.
    const presence = usePresence(
        state.status === "ready" ? state.room.id : undefined,
        me?.id ?? null,
    );
    // The last seconds tick; the phone's volume turns it down.
    useEffect(unlockAudioOnFirstGesture, []);
    useScrollToTop(
        state.status === "ready"
            ? `${state.room.status}:${state.room.turn}`
            : null,
    );
    useRememberGame(
        state.status === "ready" ? state.room.game : "board",
        "play",
        code,
        !!me,
    );

    if (state.status !== "ready")
        return <RoomStatusScreen state={state} retryGame="board" />;
    const { room, players, answers } = state;
    if (!me)
        return (
            <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-5 pt-10 text-center">
                <JoinForm room={room} players={players} />
            </main>
        );

    const isHost = room.host_player_id === me.id;
    const myTurn = room.active_team === me.team;
    const activeTeam = room.active_team ?? 1;
    const space = activeSpace(room);
    const fate = currentFateCard(room);
    const mime =
        room.status === "landed" && space === "mime"
            ? nextChallenge(room, "mime")
            : currentChallenge(room, "mime");
    const list =
        room.status === "mime" && space === "list"
            ? currentChallenge(room, "list")
            : undefined;
    // Without the board there is no TV: each phone shows the code, who answered and the results.
    const single = isSingleGame(room);
    const answered = new Set(answers.map((answer) => answer.player_id));
    const answeredChips = (
        <PlayerChips
            players={players}
            hostId={room.host_player_id}
            answered={answered}
            presence={presence}
            size="phone"
            centered
        />
    );

    return (
        <BoardLabels room={room} players={players}>
            <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-5 pt-10 text-center">
                {single && !isHost && (
                    <HostRescue
                        hostId={room.host_player_id}
                        players={players}
                        presence={presence}
                        takeOver={() => takeBoardHost(room)}
                    />
                )}
                <p className="text-ink-muted">
                    <strong className="text-ink">{me.name}</strong>
                    {/* Kept in sight so people can (re)join. */}
                    {single && ` ~ partie ${room.code}`}
                    {me.team && !room.solo && (
                        <>
                            {" "}
                            ~ équipe <TeamName team={me.team} />
                        </>
                    )}
                    {room.gifts && (
                        <>
                            {" "}
                            ~ cadeau{" "}
                            <strong className="text-accent">
                                n° {me.gift}
                            </strong>
                        </>
                    )}
                </p>

                {room.status === "lobby" && (
                    <>
                        {room.gifts && (
                            <p className="rounded-2xl surface p-5 text-lg">
                                Prenez le cadeau{" "}
                                <strong className="text-accent">
                                    {me.gift}
                                </strong>
                                .
                            </p>
                        )}
                        {single ? (
                            <PhoneLobby
                                game={room.game}
                                code={room.code}
                                players={players}
                                hostId={room.host_player_id}
                                presence={presence}
                            />
                        ) : room.solo ? (
                            !isHost && (
                                <p className="text-lg">
                                    On attend que tout le monde soit là pour que
                                    l&apos;hôte·sse lance la partie.
                                </p>
                            )
                        ) : (
                            <TeamPicker
                                room={room}
                                me={me}
                                players={players}
                                run={run}
                                busy={busy}
                            />
                        )}
                    </>
                )}

                {room.status === "rolling" &&
                    (myTurn ? (
                        <button
                            type="button"
                            aria-disabled={busy || undefined}
                            onClick={() => {
                                if (!busy) void run(() => rollDie(room));
                            }}
                            className="flex flex-col items-center gap-3 self-center rounded-2xl p-3 text-xl font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-wait"
                        >
                            {busy ? (
                                <RollingDie />
                            ) : (
                                <DieFace value={5} className="die-idle" />
                            )}
                            Lancer le dé
                        </button>
                    ) : (
                        <p className="text-xl">
                            Au tour de <TeamName team={activeTeam} /> de lancer
                            le dé.
                        </p>
                    ))}

                {room.status === "landed" && isSingleGame(room) && (
                    <p className="text-xl">
                        {space === "mime" || space === "list" ? (
                            myTurn ? (
                                "À vous de jouer !"
                            ) : (
                                <>
                                    Au tour de <TeamName team={activeTeam} />.
                                </>
                            )
                        ) : (
                            `Carte ${room.round + 1} : préparez-vous !`
                        )}
                    </p>
                )}
                {room.status === "landed" && room.die && (
                    <RollingDie
                        key={room.turn}
                        value={room.die}
                        className="self-center"
                    />
                )}
                {room.status === "landed" && room.die && (
                    <p className="text-xl">
                        <TeamName team={activeTeam} /> fait {room.die}
                        &nbsp;:
                        <br />
                        <strong>{space ? SPACE_LABELS[space] : ""}</strong>
                    </p>
                )}

                {room.status === "mime" && (
                    <>
                        {space !== "impostor" && (
                            <div className="flex justify-center">
                                <Countdown
                                    endsAt={room.round_ends_at}
                                    offset={offset}
                                    size="phone"
                                />
                            </div>
                        )}
                        {list ? (
                            <div className="flex flex-col gap-2 rounded-2xl bg-lavender p-5 text-ink">
                                <h1 className="text-2xl font-bold text-balance">
                                    {list.text}
                                </h1>
                                <p>
                                    {myTurn ? (
                                        room.solo ? (
                                            "À vous : répondez à voix haute !"
                                        ) : (
                                            "À votre équipe : répondez à voix haute !"
                                        )
                                    ) : (
                                        <>
                                            <TeamName team={activeTeam} />{" "}
                                            répond à voix haute.
                                        </>
                                    )}
                                </p>
                            </div>
                        ) : space === "impostor" ? (
                            <>
                                <ImpostorWord
                                    room={room}
                                    me={me}
                                    players={players}
                                />
                                <ImpostorVote
                                    key={room.round}
                                    room={room}
                                    me={me}
                                    players={players}
                                    answers={answers}
                                    run={run}
                                    busy={busy}
                                />
                                {single && answeredChips}
                            </>
                        ) : (
                            !myTurn && (
                                <p className="text-xl">
                                    Devinez à voix haute ce que mime{" "}
                                    <TeamName team={activeTeam} />.
                                </p>
                            )
                        )}
                    </>
                )}

                {(room.status === "landed" || room.status === "mime") &&
                    space === "mime" &&
                    mime &&
                    myTurn && <MimeCard text={mime.text} solo={room.solo} />}

                {room.status === "mime" && single && (
                    <p className="text-sm text-ink-muted">
                        {challengeScoring(room)}
                    </p>
                )}

                {room.status === "landed" &&
                    space &&
                    space !== "fate" &&
                    (!single || playedInTurn(space)) &&
                    myTurn && (
                        <Button
                            pending={busy}
                            onClick={() =>
                                void run(() => drawCard(room, space))
                            }
                        >
                            {drawLabel(space, single)}
                        </Button>
                    )}

                {room.status === "answering" && (
                    <>
                        <div className="flex justify-center">
                            <Countdown
                                endsAt={room.round_ends_at}
                                offset={offset}
                                size="phone"
                            />
                        </div>
                        {space === "who" ? (
                            <WhoForm
                                key={room.round}
                                room={room}
                                me={me}
                                players={players}
                                answers={answers}
                                run={run}
                                busy={busy}
                            />
                        ) : space === "common" ? (
                            <CommonForm
                                key={room.round}
                                room={room}
                                me={me}
                                answers={answers}
                                run={run}
                                busy={busy}
                            />
                        ) : (
                            <QuizForm
                                room={room}
                                me={me}
                                answers={answers}
                                run={run}
                                busy={busy}
                            />
                        )}
                        {single && answered.has(me.id) && answeredChips}
                    </>
                )}

                {room.status === "grouping" && !isHost && (
                    <p className="text-xl">{HOST_REVIEWING}</p>
                )}

                {room.status === "reveal" && me.team && (
                    <p className="rounded-2xl surface p-5 text-xl">
                        <MyMoves
                            room={room}
                            steps={
                                roundMoves(room, answers, players)[
                                    me.team - 1
                                ] ?? 0
                            }
                        />
                        {!single && (
                            <>
                                <br />
                                Le détail est sur la TV.
                            </>
                        )}
                    </p>
                )}

                {room.status === "reveal" && single && (
                    <SingleGameResults
                        room={room}
                        players={players}
                        answers={answers}
                        me={me}
                    />
                )}

                {room.status === "fate" && fate && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-red p-5 text-white">
                        <p>
                            Coup du sort pour <TeamName team={activeTeam} />
                        </p>
                        <h1 className="text-2xl font-bold">{fate.title}</h1>
                        <p>{fate.text}</p>
                    </div>
                )}
                {/* The team applies its own card; the host has the same controls below. */}
                {room.status === "fate" && myTurn && !isHost && (
                    <FateControls
                        key={room.turn}
                        room={room}
                        players={players}
                        run={run}
                        busy={busy}
                    />
                )}

                {room.status === "ended" && (
                    <GameOver
                        won={
                            !!me.team &&
                            teamRanking(room).some(
                                ({ team, rank }) =>
                                    team === me.team && rank === 1,
                            )
                        }
                        homeHref={GAME_PATHS[room.game].home}
                        replay={
                            isHost
                                ? () =>
                                      restartBoardGame(
                                          room,
                                          room.game === "board"
                                              ? undefined
                                              : drawDeck(
                                                    cardIdsOf(room.game),
                                                    room.deck.length,
                                                    new Set(
                                                        Object.keys(played),
                                                    ),
                                                ),
                                      )
                                : undefined
                        }
                    >
                        <ol className="flex flex-col gap-2 text-xl">
                            {teamRanking(room).map(
                                ({ team, position, rank }) => (
                                    <li key={team}>
                                        {rank}. <TeamName team={team} /> ~{" "}
                                        {countOf(position, unitOf(room))}
                                    </li>
                                ),
                            )}
                        </ol>
                    </GameOver>
                )}

                <ErrorMessage message={error} />

                {isHost && room.status !== "ended" && (
                    <HostControls
                        room={room}
                        players={players}
                        answers={answers}
                        offset={offset}
                        presence={presence}
                        myTurn={myTurn}
                    />
                )}
            </main>
        </BoardLabels>
    );
}
