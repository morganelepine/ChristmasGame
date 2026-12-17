import type { Player } from "@/lib/types";
import { RankLabel, rankPlayers } from "./Scoreboard";

// rank starts at 0; entries with the same rank stand at the same height.
export type PodiumEntry = {
    id: string;
    name: string;
    rank: number;
    score: string;
};

// Display order left to right: 2nd, 1st, 3rd. Revealed from 3rd to 1st.
const STEPS = [
    { place: 1, delayMs: 700 },
    { place: 0, delayMs: 1400 },
    { place: 2, delayMs: 0 },
];
// Indexed by rank, not place, so tied entries stand at the same height.
const HEIGHTS = ["h-80", "h-56", "h-40"];
const REST_DELAY_MS = 2200;
// Confetti is rendered by the parent: position: fixed breaks inside a scaled (transformed) ancestor.
export const PODIUM_CONFETTI_DELAY_MS = 1700;

const points = (total: number) => `${total} pt${total > 1 ? "s" : ""}`;

export const playerPodium = (players: Player[]): PodiumEntry[] =>
    rankPlayers(players).map((player) => ({
        id: player.id,
        name: player.name,
        rank: player.rank,
        score: points(player.total),
    }));

function Step({ entry, delayMs }: { entry: PodiumEntry; delayMs: number }) {
    return (
        <li
            className="podium-rise flex w-64 flex-col items-center gap-3"
            style={{ animationDelay: `${delayMs}ms` }}
        >
            <span className="text-6xl">
                <RankLabel rank={entry.rank} />
            </span>
            <span className="w-full truncate text-center text-4xl font-semibold">
                {entry.name}
            </span>
            <div
                className={`surface flex w-full items-start justify-center rounded-t-2xl pt-4 ${HEIGHTS[entry.rank]}`}
            >
                <span className="font-display text-5xl text-gold-300">
                    {entry.score}
                </span>
            </div>
        </li>
    );
}

export function Podium({ entries }: { entries: PodiumEntry[] }) {
    const rest = entries.slice(3);

    return (
        <div className="flex flex-col items-center gap-10">
            <ol className="flex items-end justify-center gap-6">
                {STEPS.map(({ place, delayMs }) =>
                    entries[place] ? (
                        <Step
                            key={entries[place].id}
                            entry={entries[place]}
                            delayMs={delayMs}
                        />
                    ) : null,
                )}
            </ol>
            {rest.length > 0 && (
                <ol
                    className="podium-rise flex flex-wrap justify-center gap-4 text-2xl"
                    style={{ animationDelay: `${REST_DELAY_MS}ms` }}
                >
                    {rest.map((entry) => (
                        <li
                            key={entry.id}
                            className="surface rounded-full px-5 py-2"
                        >
                            {entry.rank + 1}. {entry.name} ~ {entry.score}
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
