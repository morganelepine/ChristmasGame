import {
    computeRound,
    type Column,
    type Group,
    type Review,
    type RoundResult,
} from "@/lib/scoring";
import { Sparkles } from "./Sparkles";
import { COLUMN_LABELS, type CardType } from "@/data/cards";
import type { Answer, Player } from "@/lib/types";

const COLUMNS: Column[] = ["most", "least"];

const STAGGER_MS = 350;
const POINTS_DELAY_MS = 400;

// Time for every card (and its points) to be revealed, so the scoreboard can update afterwards.
export function revealDurationMs(result: RoundResult): number {
    return (
        (result.most.length + result.least.length) * STAGGER_MS +
        POINTS_DELAY_MS +
        300
    );
}

type RowProps = {
    group: Group;
    names: string;
    delayMs: number;
    sparkles: boolean;
};

function GroupRow({ group, names, delayMs, sparkles }: RowProps) {
    const count = group.playerIds.length;
    const pointsDelay = { animationDelay: `${delayMs + POINTS_DELAY_MS}ms` };
    return (
        <li
            className={`flip-in flex items-center gap-4 rounded-2xl surface px-5 py-2 ${group.rejected ? "opacity-60" : ""}`}
            style={{ animationDelay: `${delayMs}ms` }}
        >
            <span className="min-w-12 rounded-full bg-snow-50/10 px-3 py-1 text-center text-xl font-bold tabular-nums">
                <span aria-hidden>×{count}</span>
                <span className="sr-only">
                    {count} joueur·euse{count > 1 ? "·s" : ""} :
                </span>
            </span>
            <div className="flex-1">
                <p
                    className={`text-2xl font-semibold ${group.rejected ? "line-through" : ""}`}
                >
                    {group.label}
                </p>
                <p className="text-lg text-snow-50/90">{names}</p>
            </div>
            {group.rejected ? (
                <span
                    className="points-pop rounded-full bg-berry-500 px-4 py-1 text-xl font-semibold text-white"
                    style={pointsDelay}
                >
                    Refusée
                </span>
            ) : (
                <span
                    className={`points-pop relative text-3xl font-bold tabular-nums ${group.points ? "text-gold-300" : "text-snow-300"}`}
                    style={pointsDelay}
                >
                    +{group.points}
                    {sparkles && (
                        <Sparkles delayMs={delayMs + POINTS_DELAY_MS + 150} />
                    )}
                </span>
            )}
        </li>
    );
}

type Props = {
    answers: Answer[];
    players: Player[];
    review: Review;
    type: CardType;
};

export function RevealBoard({ answers, players, review, type }: Props) {
    const result = computeRound(answers, review, type);
    const delayOf = (column: Column, index: number) =>
        (column === "most" ? index : result.most.length + index) * STAGGER_MS;
    const nameOf = (id: string) =>
        players.find((player) => player.id === id)?.name ?? "?";
    const answered = new Set(answers.map((answer) => answer.player_id));
    const absent = players
        .filter((player) => !answered.has(player.id))
        .map((player) => player.name);

    return (
        <div className="flex flex-col gap-6">
            {/* Shared rows: the answers start at the same height even if one hint is longer. */}
            <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-x-8 gap-y-3">
                {COLUMNS.map((column) => (
                    <section
                        key={column}
                        className="row-span-3 grid grid-rows-subgrid"
                    >
                        <h3 className="text-3xl font-bold">
                            {COLUMN_LABELS[type][column].title}
                        </h3>
                        <p className="text-lg text-snow-300">
                            {COLUMN_LABELS[type][column].scoring}
                        </p>
                        <div className="flex flex-col gap-3">
                            <ul className="flex flex-col gap-3">
                                {result[column].map((group, index) => (
                                    <GroupRow
                                        key={group.key}
                                        group={group}
                                        names={group.playerIds
                                            .map(nameOf)
                                            .join(", ")}
                                        delayMs={delayOf(column, index)}
                                        sparkles={
                                            type === "common" &&
                                            column === "least" &&
                                            !group.rejected &&
                                            group.points === 2
                                        }
                                    />
                                ))}
                            </ul>
                            {result.silentPlayerIds[column].length > 0 && (
                                <p className="text-xl text-snow-300">
                                    Sans réponse :{" "}
                                    {result.silentPlayerIds[column]
                                        .map(nameOf)
                                        .join(", ")}
                                </p>
                            )}
                        </div>
                    </section>
                ))}
            </div>
            {absent.length > 0 && (
                <p className="text-xl text-snow-300">
                    N&apos;ont pas répondu : {absent.join(", ")}
                </p>
            )}
        </div>
    );
}
