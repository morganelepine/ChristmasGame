"use client";

import type { ReactNode } from "react";
import {
    CHOICE_LETTERS,
    LIST_PARTIAL,
    LIST_TARGET,
    REWARDS,
} from "@/data/board";
import {
    activeSpace,
    choiceOrder,
    currentChallenge,
    currentQuiz,
    impostorOf,
    impostorVotes,
    isSingleGame,
    quizMoves,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { countOf, plural } from "@/lib/format";
import { roundMoves, TeamName, unitOf, useTeamLabel } from "./shared";

// Results of a card, on the TV around the board, or on the phones for the games played alone.
export type ResultSize = "tv" | "phone";

export function Points({ value }: { value: number }) {
    return (
        <strong className={value ? "text-accent" : "text-ink-muted"}>
            {value ? `+${value}` : 0}
        </strong>
    );
}

const QUIZ_SIZES = {
    tv: {
        list: "max-w-5xl grid-cols-2 gap-4",
        choice: "p-4 text-3xl",
        teams: "justify-center gap-x-5 text-2xl",
    },
    phone: {
        list: "grid-cols-1 gap-2 text-left",
        choice: "p-3 text-lg",
        teams: "gap-x-4 text-base",
    },
} as const;

// The choices of a Culture G question; once revealed, the right one and who picked what.
export function QuizChoices({
    room,
    answers,
    size,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    size: ResultSize;
}) {
    const question = currentQuiz(room);
    if (!question) return null;
    const classes = QUIZ_SIZES[size];
    const reveal = room.status === "reveal";
    const moves = reveal ? quizMoves(room, question, answers) : [];
    return (
        <ol className={`grid w-full ${classes.list}`}>
            {choiceOrder(room).map((choice, i) => {
                const right = reveal && choice === question.answer;
                const teams = answers
                    .filter((answer) => answer.choice === choice)
                    .map((answer) => answer.team);
                return (
                    <li
                        key={choice}
                        className={`rounded-xl ${classes.choice} ${right ? "bg-yellow text-ink" : "bg-cream"}`}
                    >
                        <strong>{CHOICE_LETTERS[i]}.</strong>{" "}
                        {question.choices[choice]}
                        {right && (
                            <span className="sr-only"> (bonne réponse)</span>
                        )}
                        {/* Points next to each name: no separate summary, more room for the choices. */}
                        {reveal && teams.length > 0 && (
                            <span className={`flex flex-wrap ${classes.teams}`}>
                                {teams.map((team) => (
                                    <span key={team}>
                                        <TeamName team={team} />{" "}
                                        <Points value={moves[team - 1] ?? 0} />
                                    </span>
                                ))}
                            </span>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

const CHALLENGE_SIZES = {
    tv: {
        gap: "gap-8",
        title: "text-6xl",
        outcome: "text-5xl",
        votes: "gap-x-10 text-3xl",
        winners: "gap-x-10 text-4xl",
        none: "text-3xl",
    },
    phone: {
        gap: "gap-4",
        title: "text-2xl",
        outcome: "text-xl",
        votes: "gap-x-6",
        winners: "gap-x-6 text-lg",
        none: "",
    },
} as const;

// Result of a Mime, a Cite 5 or an Imposteur.
export function ChallengeOutcome({
    room,
    answers,
    players,
    size,
}: {
    room: BoardRoom;
    answers: BoardAnswer[];
    players: BoardPlayer[];
    size: ResultSize;
}) {
    const label = useTeamLabel();
    const classes = CHALLENGE_SIZES[size];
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
    // Most suspected first; only people who got votes.
    const votes =
        space === "impostor"
            ? [...impostorVotes(answers)].sort((a, b) => b[1] - a[1])
            : [];
    return (
        <div
            className={`m-auto flex flex-col items-center text-center ${classes.gap}`}
        >
            {title && (
                <h2 className={`font-bold text-balance ${classes.title}`}>
                    {title}
                </h2>
            )}
            <p className={`text-balance ${classes.outcome}`}>{outcome}</p>
            {votes.length > 0 && (
                <ul
                    className={`flex flex-wrap justify-center ${classes.votes}`}
                >
                    {votes.map(([id, count]) => (
                        <li key={id}>
                            {players.find((player) => player.id === id)?.name} :{" "}
                            {countOf(count, "vote")}
                        </li>
                    ))}
                </ul>
            )}
            {winners.length > 0 ? (
                <ul
                    className={`flex flex-wrap justify-center ${classes.winners}`}
                >
                    {winners.map(({ team, steps }) => (
                        <li key={team}>
                            <TeamName team={team} /> <Points value={steps} />{" "}
                            {plural(steps, unitOf(room))}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className={`text-ink-muted ${classes.none}`}>
                    {isSingleGame(room)
                        ? "Personne ne marque cette fois."
                        : "Personne n'avance cette fois."}
                </p>
            )}
        </div>
    );
}

// Without the board: each player's points so far, and those of the card being revealed.
export function singleGameScores(
    room: BoardRoom,
    answers: BoardAnswer[],
    players: BoardPlayer[],
) {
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
    return { scored, roundPoints };
}

// How a Mime, a Cite 5 or an Imposteur scores, shown while it is played.
export function challengeScoring(room: BoardRoom): string {
    const best = `+${countOf(REWARDS.best, unitOf(room))}`;
    const correct = `+${countOf(REWARDS.correct, unitOf(room))}`;
    switch (activeSpace(room)) {
        case "impostor":
            return isSingleGame(room)
                ? `Démasqué·e avec le plus de votes, sans égalité : ${correct} pour chacun·e des autres ; sinon ${best} pour l'imposteur·ice.`
                : `Démasqué avec le plus de votes, sans égalité : ${correct} pour les autres équipes ; sinon ${best} pour son équipe.`;
        case "list":
            return `${LIST_TARGET} bonnes réponses : ${best} ; ${LIST_PARTIAL} ou ${LIST_TARGET - 1} : ${correct}.`;
        default:
            return `Trouvé à temps : ${best} pour qui mime, ${correct} pour qui trouve.`;
    }
}
