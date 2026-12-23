"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { plural } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion";
import type { Player } from "@/lib/types";
import { AnimatedNumber } from "./AnimatedNumber";

const MEDALS = ["🥇", "🥈", "🥉"];

// Medal emoji for the eye, plain rank for screen readers.
export function RankLabel({ rank }: { rank: number }) {
    return (
        <>
            <span aria-hidden>{MEDALS[rank] ?? rank + 1}</span>
            <span className="sr-only">
                {rank === 0 ? "1re" : `${rank + 1}e`} place,
            </span>
        </>
    );
}

// What the ranking needs: the board's games played alone pass their points as score.
export type ScoredPlayer = Pick<Player, "id" | "name" | "score">;

export type RankedPlayer<P extends ScoredPlayer = Player> = P & {
    total: number;
    rank: number;
};

// Players with the same total share the same rank (and medal).
export function rankPlayers<P extends ScoredPlayer>(
    players: P[],
    roundPoints: Record<string, number> = {},
): RankedPlayer<P>[] {
    const sorted = players
        .map((player) => ({
            ...player,
            total: player.score + (roundPoints[player.id] ?? 0),
        }))
        .sort(
            (a, b) => b.total - a.total || a.name.localeCompare(b.name, "fr"),
        );
    return sorted.map((player) => ({
        ...player,
        rank: sorted.findIndex((other) => other.total === player.total),
    }));
}

// FLIP: rows slide from their previous position to the new one when the order changes.
// order: the rows' ids in order; offsets are only read when it changes.
function useReorderAnimation(order: string) {
    const rows = useRef(new Map<string, HTMLLIElement>());
    const previousTops = useRef(new Map<string, number>());

    useLayoutEffect(() => {
        const animate = !prefersReducedMotion();
        for (const [id, row] of rows.current) {
            const top = row.offsetTop;
            const previous = previousTops.current.get(id);
            if (animate && previous !== undefined && previous !== top) {
                row.animate(
                    [
                        { transform: `translateY(${previous - top}px)` },
                        { transform: "none" },
                    ],
                    {
                        duration: 700,
                        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
                    },
                );
            }
            previousTops.current.set(id, top);
        }
    }, [order]);

    return (id: string) => (row: HTMLLIElement | null) => {
        if (row) rows.current.set(id, row);
        else rows.current.delete(id);
    };
}

type Props = {
    players: ScoredPlayer[];
    roundPoints?: Record<string, number>;
    highlightId?: string | null;
    // When set, the ranking is first shown without the round's points, which are added after this delay.
    revealDelayMs?: number;
    // Under a card's results, so the ranking does not read as more answers.
    title?: string;
};

export function Scoreboard({
    players,
    roundPoints = {},
    highlightId,
    revealDelayMs,
    title,
}: Props) {
    const titleId = useId();
    const [pointsAdded, setPointsAdded] = useState(revealDelayMs === undefined);

    useEffect(() => {
        if (revealDelayMs === undefined) return;
        const timer = setTimeout(() => setPointsAdded(true), revealDelayMs);
        return () => clearTimeout(timer);
    }, [revealDelayMs]);

    const ranked = rankPlayers(players, pointsAdded ? roundPoints : {});
    const rowRef = useReorderAnimation(
        ranked.map((player) => player.id).join(),
    );

    const list = (
        <ol
            aria-labelledby={title ? titleId : undefined}
            className="flex flex-col gap-2 text-lg"
        >
            {ranked.map((player) => {
                const gained = pointsAdded ? roundPoints[player.id] : 0;
                return (
                    <li
                        key={player.id}
                        ref={rowRef(player.id)}
                        className={`flex items-center gap-3 rounded-xl px-4 py-2 ${player.id === highlightId ? "bg-yellow/30 ring-2 ring-accent" : "surface"}`}
                    >
                        <span className="w-10 text-center tabular-nums">
                            <RankLabel rank={player.rank} />
                        </span>
                        <span className="flex-1 truncate">{player.name}</span>
                        {gained ? (
                            <span className="gain-in text-accent">
                                +{gained}
                            </span>
                        ) : null}
                        <span className="font-bold tabular-nums">
                            <AnimatedNumber value={player.total} />{" "}
                            {plural(player.total, "pt")}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
    if (!title) return list;
    return (
        <section className="flex flex-col gap-4 border-t border-ink/15 pt-6">
            <h2 id={titleId} className="text-2xl">
                {title}
            </h2>
            {list}
        </section>
    );
}
