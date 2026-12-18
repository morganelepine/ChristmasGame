"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Countdown } from "@/components/Countdown";
import { ErrorMessage } from "@/components/ErrorMessage";
import { RoomStatusScreen } from "@/components/RoomStatusScreen";
import { SelectField } from "@/components/SelectField";
import { NameField } from "@/components/NameField";
import { TextField } from "@/components/TextField";
import { TextLink } from "@/components/TextLink";
import { LIST_TARGET, SPACE_LABELS, TEAMS } from "@/data/board";
import { COLUMN_LABELS } from "@/data/cards";
import { useAction } from "@/hooks/useAction";
import { useBoardRoom } from "@/hooks/useBoardRoom";
import { usePresence } from "@/hooks/usePresence";
import { GiveHostRole } from "../play/HostCandidates";
import { DieFace, RollingDie } from "./Die";
import { useServerOffset } from "@/hooks/useServerClock";
import {
    chooseTeam,
    closeBoardAnswers,
    drawFateCard,
    endBoardGame,
    joinBoardRoom,
    nextTurn,
    restartBoardGame,
    showBoardScores,
    showChallengeResult,
    rollDie,
    startBoardGame,
    startChallenge,
    startQuestion,
    submitBoardAnswer,
    updateBoardReview,
    transferBoardHost,
    rollAgain,
} from "@/lib/board";
import {
    activeSpace,
    addMoves,
    choiceOrder,
    currentCommonCard,
    currentFateCard,
    currentChallenge,
    currentImpostorCard,
    impostorOf,
    currentQuiz,
    currentWhoCard,
    expectedAnswers,
    nextChallenge,
    teamAnswers,
    teamRanking,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { randomNickname } from "@/lib/nicknames";
import {
    BoardHostSetupForm,
    BoardSettingsFields,
    PANEL_CLASS,
    saveBoardSettings,
} from "./BoardSettings";
import { ReviewPanel } from "../play/ReviewPanel";
import { FateControls } from "./FateControls";
import { BoardLabels, cases, roundMoves, TeamName } from "./shared";

const LETTERS = ["A", "B", "C", "D"];
const REVEAL_DELAY_MS = 1000;
// Long enough to see the die land and the space on the TV.
const QUESTION_DELAY_MS = 3000;

function MyMoves({ steps, solo }: { steps: number; solo: boolean }) {
    if (steps === 0)
        return solo ? (
            <>Vous n&apos;avancez pas cette fois.</>
        ) : (
            <>Votre équipe n&apos;avance pas cette fois.</>
        );
    return (
        <>
            {solo ? "Vous avancez de" : "Votre équipe avance de"}{" "}
            <strong className="text-accent">
                {steps} case{steps > 1 ? "s" : ""}
            </strong>
            .
        </>
    );
}

type Run = (action: () => Promise<unknown>) => Promise<boolean>;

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

function ListResult({
    room,
    run,
    busy,
}: {
    room: BoardRoom;
    run: Run;
    busy: boolean;
}) {
    const counts = Array.from({ length: LIST_TARGET + 1 }, (_, i) => i);
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">
                Combien de bonnes réponses&nbsp;?
            </legend>
            <div className="grid grid-cols-3 gap-2">
                {counts.map((found) => (
                    <Button
                        key={found}
                        variant="secondary"
                        pending={busy}
                        onClick={() =>
                            void run(() => showChallengeResult(room, found))
                        }
                    >
                        {found}
                    </Button>
                ))}
            </div>
        </fieldset>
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
    const card = currentImpostorCard(room);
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

function ImpostorResult({
    room,
    run,
    busy,
}: {
    room: BoardRoom;
    run: Run;
    busy: boolean;
}) {
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">
                L&apos;imposteur a-t-il été démasqué&nbsp;?
            </legend>
            <Button
                variant="secondary"
                pending={busy}
                onClick={() => void run(() => showChallengeResult(room, 1))}
            >
                Oui, démasqué
            </Button>
            <Button
                variant="secondary"
                pending={busy}
                onClick={() => void run(() => showChallengeResult(room, 0))}
            >
                Non, il ou elle s&apos;en sort
            </Button>
        </fieldset>
    );
}

function MimeResult({
    room,
    run,
    busy,
}: {
    room: BoardRoom;
    run: Run;
    busy: boolean;
}) {
    const finders = room.positions
        .map((_, i) => i + 1)
        .filter((team) => team !== room.active_team);
    const finish = (finder: number | null) =>
        void run(() => showChallengeResult(room, finder ?? 0));
    return (
        <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-semibold">Qui a trouvé&nbsp;?</legend>
            {finders.map((team) => (
                <Button
                    key={team}
                    variant="secondary"
                    pending={busy}
                    onClick={() => finish(team)}
                >
                    <TeamName team={team} />
                </Button>
            ))}
            <Button
                variant="secondary"
                pending={busy}
                onClick={() => finish(null)}
            >
                Personne n&apos;a trouvé à temps
            </Button>
        </fieldset>
    );
}

function JoinForm({
    room,
    players,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
}) {
    const [name, setName] = useState("");
    const { run, busy, error } = useAction();
    const taken = players.map((player) => player.name);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        void run(() =>
            joinBoardRoom(room.id, name.trim() || randomNickname(taken)),
        );
    };

    if (room.status !== "lobby")
        return <p className="text-xl">Cette partie a déjà commencé.</p>;
    // The first person to sign up becomes the host and sets the game up.
    if (room.host_player_id === null)
        return <BoardHostSetupForm room={room} players={players} />;
    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">
                Rejoindre la partie « {room.code} »
            </h1>
            <NameField value={name} onChange={setName} taken={taken} />
            <Button type="submit" pending={busy}>
                {busy ? "Connexion…" : "Rejoindre"}
            </Button>
            <ErrorMessage message={error} />
        </form>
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
                    {LETTERS[i]}. {question.choices[choice]}
                </Button>
            ))}
            <p className="text-sm text-ink-muted">
                {ours
                    ? room.solo
                        ? "Réponse verrouillée."
                        : "Réponse de l'équipe verrouillée."
                    : room.solo
                      ? "Une seule réponse, la plus rapide gagne 2 cases."
                      : "Une seule réponse par équipe, la plus rapide gagne 2 cases."}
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
                <div className="flex flex-col gap-2 rounded-2xl surface p-5">
                    <p className="font-semibold text-accent">
                        {room.solo
                            ? "Réponses verrouillées"
                            : "Réponses de l'équipe verrouillées"}
                    </p>
                    <p>
                        {labels.most.title} :{" "}
                        <strong>{ours.most || "—"}</strong>
                    </p>
                    <p>
                        {labels.least.title} :{" "}
                        <strong>{ours.least || "—"}</strong>
                    </p>
                </div>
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

// Everyone votes on their own phone, as in the card game: no team discussion here.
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
    const mine = answers.find((answer) => answer.player_id === me.id);
    if (!card) return null;
    const labels = COLUMN_LABELS.who;
    const options = [
        { value: "", label: "Choisir…" },
        ...players
            .map((player) => player.name)
            .sort((a, b) => a.localeCompare(b, "fr"))
            .map((name) => ({ value: name, label: name })),
    ];

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        void run(() => submitBoardAnswer(room, me, { most, least }));
    };

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold text-balance">{card.prompt}</h1>
            {mine ? (
                <div className="flex flex-col gap-2 rounded-2xl surface p-5">
                    <p className="font-semibold text-accent">Vote enregistré</p>
                    <p>
                        {labels.most.title} : <strong>{mine.most}</strong>
                    </p>
                    <p>
                        {labels.least.title} : <strong>{mine.least}</strong>
                    </p>
                </div>
            ) : (
                <form
                    onSubmit={onSubmit}
                    className="flex flex-col gap-4 text-left"
                >
                    <SelectField
                        label={labels.most.title}
                        hint={labels.most.hint}
                        value={most}
                        options={options}
                        onChange={setMost}
                    />
                    <SelectField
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
                        {busy ? "Envoi…" : "Valider mon vote"}
                    </Button>
                    <p className="text-sm text-center text-ink-muted">
                        Chacun·e vote pour soi, et votre vote est définitif.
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
    run,
    busy,
    myTurn,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    answers: BoardAnswer[];
    offset: number;
    run: Run;
    busy: boolean;
    myTurn: boolean;
}) {
    const space = activeSpace(room);
    const everyoneAnswered = answers.length >= expectedAnswers(room, players);

    // Answers are shown 1 s after every team has answered or after the time is up,
    // as in the card game's useAutoReveal (the 1 s leaves room for late answers).
    useEffect(() => {
        if (room.status !== "answering" || !room.round_ends_at) return;
        const delay = everyoneAnswered
            ? REVEAL_DELAY_MS
            : new Date(room.round_ends_at).getTime() -
              offset -
              Date.now() +
              REVEAL_DELAY_MS;
        const timer = setTimeout(
            () => void closeBoardAnswers(room).catch(() => {}),
            Math.max(0, delay),
        );
        return () => clearTimeout(timer);
    }, [room, everyoneAnswered, offset]);

    // Questions, Cite 5 and Imposteur start on their own: the host has nothing to decide there.
    // A mime waits for the host, so the team can read its scene first.
    useEffect(() => {
        if (room.status !== "landed") return;
        const start =
            space === "quiz" || space === "common" || space === "who"
                ? () => startQuestion(room, space)
                : space === "list" || space === "impostor"
                  ? () => startChallenge(room, space)
                  : null;
        if (!start) return;
        const timer = setTimeout(() => void run(start), QUESTION_DELAY_MS);
        return () => clearTimeout(timer);
    }, [room, space, run]);

    const moves =
        room.status === "reveal" ? roundMoves(room, answers, players) : [];
    const anyMove = moves.some((steps) => steps > 0);

    return (
        <section className="flex flex-col gap-3 border-t border-ink/15 pt-5">
            <h2 className="text-lg font-semibold text-accent">
                Vous êtes l&apos;hôte·sse
            </h2>
            {room.status === "lobby" && (
                <>
                    <div className={PANEL_CLASS}>
                        <BoardSettingsFields
                            value={{
                                solo: room.solo,
                                gifts: room.gifts,
                                rounds: room.rounds,
                                seconds: room.timer_seconds,
                            }}
                            onChange={(change) =>
                                void run(() => saveBoardSettings(room, change))
                            }
                            busy={busy}
                        />
                    </div>
                    <Button
                        pending={busy}
                        onClick={() => void run(() => startBoardGame(room))}
                    >
                        Lancer la partie
                    </Button>
                </>
            )}
            {room.status === "landed" &&
                (space === "mime" ? (
                    <Button
                        pending={busy}
                        onClick={() =>
                            void run(() => startChallenge(room, space))
                        }
                    >
                        Lancer le chrono
                    </Button>
                ) : space === "fate" ? (
                    // The team draws its own card; the host can do it for them.
                    !myTurn && (
                        <Button
                            variant="secondary"
                            pending={busy}
                            onClick={() => void run(() => drawFateCard(room))}
                        >
                            Tirer la carte pour{" "}
                            <TeamName team={room.active_team ?? 1} />
                        </Button>
                    )
                ) : space === "start" ? (
                    <Button
                        pending={busy}
                        onClick={() => void run(() => nextTurn(room))}
                    >
                        Tour suivant
                    </Button>
                ) : null)}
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
                            nextTurn(
                                room,
                                anyMove
                                    ? addMoves(room.positions, moves)
                                    : null,
                            ),
                        )
                    }
                >
                    {anyMove
                        ? "Avancer les pions et passer au tour suivant"
                        : "Tour suivant"}
                </Button>
            )}
            {room.status === "mime" &&
                (space === "list" ? (
                    <ListResult room={room} run={run} busy={busy} />
                ) : space === "impostor" ? (
                    <ImpostorResult room={room} run={run} busy={busy} />
                ) : (
                    <MimeResult room={room} run={run} busy={busy} />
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
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() => {
                        if (
                            window.confirm(
                                "Terminer la partie et afficher le classement ?",
                            )
                        )
                            void run(() => endBoardGame(room));
                    }}
                >
                    Terminer la partie
                </Button>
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
        </section>
    );
}

export function BoardPlayScreen({ code }: { code: string }) {
    const state = useBoardRoom(code);
    const offset = useServerOffset();
    const { run, busy, error } = useAction();
    const ready = state.status === "ready";
    // Announced so the TV can offer the host role to someone else if the host leaves.
    usePresence(
        ready ? state.room.id : undefined,
        (ready &&
            state.players.find((player) => player.user_id === state.userId)
                ?.id) ||
            null,
    );

    if (state.status !== "ready") return <RoomStatusScreen state={state} />;
    const { room, players, answers } = state;
    const me = players.find((player) => player.user_id === state.userId);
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

    return (
        <BoardLabels room={room} players={players}>
            <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-5 pt-10 text-center">
                <p className="text-ink-muted">
                    <strong className="text-ink">{me.name}</strong>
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
                        {room.solo ? (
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

                {room.status === "landed" && room.die && (
                    <RollingDie
                        key={room.turn}
                        value={room.die}
                        className="self-center"
                    />
                )}
                {room.status === "landed" && (
                    <p className="text-xl">
                        <TeamName team={activeTeam} /> fait {room.die}
                        <br />
                        et tombe sur{" "}
                        <strong>{space ? SPACE_LABELS[space] : ""}</strong>.
                    </p>
                )}
                {room.status === "landed" && space === "fate" && myTurn && (
                    <Button
                        pending={busy}
                        onClick={() => void run(() => drawFateCard(room))}
                    >
                        Tirer une carte Coup du sort
                    </Button>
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
                            <ImpostorWord
                                room={room}
                                me={me}
                                players={players}
                            />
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
                    </>
                )}

                {room.status === "grouping" && !isHost && (
                    <p className="text-xl">
                        L&apos;hôte·sse vérifie les réponses…
                    </p>
                )}

                {room.status === "reveal" && me.team && (
                    <p className="rounded-2xl surface p-5 text-xl">
                        <MyMoves
                            steps={
                                roundMoves(room, answers, players)[
                                    me.team - 1
                                ] ?? 0
                            }
                            solo={room.solo}
                        />
                        <br />
                        Le détail est sur la TV.
                    </p>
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
                {/* The host has the same button in FateControls. */}
                {room.status === "fate" &&
                    fate?.effect.kind === "rollAgain" &&
                    myTurn &&
                    !isHost && (
                        <Button
                            pending={busy}
                            onClick={() => void run(() => rollAgain(room))}
                        >
                            Relancer le dé
                        </Button>
                    )}

                {room.status === "ended" && (
                    <>
                        <h1 className="text-3xl font-bold">Classement final</h1>
                        <ol className="flex flex-col gap-2 text-xl">
                            {teamRanking(room).map(
                                ({ team, position, rank }) => (
                                    <li key={team}>
                                        {rank}. <TeamName team={team} /> ~{" "}
                                        {cases(position)}
                                    </li>
                                ),
                            )}
                        </ol>
                        {isHost ? (
                            <Button
                                pending={busy}
                                onClick={() =>
                                    void run(() => restartBoardGame(room))
                                }
                            >
                                Rejouer avec les mêmes joueur·euse·s
                            </Button>
                        ) : (
                            <p className="text-ink-muted">
                                L&apos;hôte·sse peut relancer une partie.
                            </p>
                        )}
                        <TextLink href="/plateau">Quitter la partie</TextLink>
                    </>
                )}

                <ErrorMessage message={error} />

                {isHost && room.status !== "ended" && (
                    <HostControls
                        room={room}
                        players={players}
                        answers={answers}
                        offset={offset}
                        run={run}
                        busy={busy}
                        myTurn={myTurn}
                    />
                )}
            </main>
        </BoardLabels>
    );
}
