import type { Player } from "@/lib/types";
import { RankLabel, rankPlayers, type RankedPlayer } from "./Scoreboard";

// Display order left to right: 2nd, 1st, 3rd. Revealed from 3rd to 1st.
const STEPS = [
    { place: 1, delayMs: 700 },
    { place: 0, delayMs: 1400 },
    { place: 2, delayMs: 0 },
];
// Indexed by rank, not place, so tied players stand at the same height.
const HEIGHTS = ["h-80", "h-56", "h-40"];
const REST_DELAY_MS = 2200;
// Confetti is rendered by the parent: position: fixed breaks inside a scaled (transformed) ancestor.
export const PODIUM_CONFETTI_DELAY_MS = 1700;

function Step({ player, delayMs }: { player: RankedPlayer; delayMs: number }) {
    return (
        <li
            className="podium-rise flex w-64 flex-col items-center gap-3"
            style={{ animationDelay: `${delayMs}ms` }}
        >
            <span className="text-6xl">
                <RankLabel rank={player.rank} />
            </span>
            <span className="w-full truncate text-center text-4xl font-semibold">
                {player.name}
            </span>
            <div
                className={`surface flex w-full items-start justify-center rounded-t-2xl pt-4 ${HEIGHTS[player.rank]}`}
            >
                <span className="font-display text-5xl text-gold-300">
                    {player.total} pt{player.total > 1 ? "s" : ""}
                </span>
            </div>
        </li>
    );
}

export function Podium({ players }: { players: Player[] }) {
    const ranked = rankPlayers(players);
    const rest = ranked.slice(3);

    return (
        <div className="flex flex-col items-center gap-10">
            <ol className="flex items-end justify-center gap-6">
                {STEPS.map(({ place, delayMs }) =>
                    ranked[place] ? (
                        <Step
                            key={ranked[place].id}
                            player={ranked[place]}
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
                    {rest.map((player) => (
                        <li
                            key={player.id}
                            className="surface rounded-full px-5 py-2"
                        >
                            {player.rank + 1}. {player.name} ~ {player.total} pt
                            {player.total > 1 ? "s" : ""}
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
