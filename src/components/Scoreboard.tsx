import type { Player } from "@/lib/types";

const MEDALS = ["🥇", "🥈", "🥉"];

type Props = {
  players: Player[];
  roundPoints?: Record<string, number>;
  highlightId?: string | null;
  large?: boolean;
};

export function Scoreboard({ players, roundPoints = {}, highlightId, large = false }: Props) {
  const ranked = players
    .map((player) => ({ ...player, total: player.score + (roundPoints[player.id] ?? 0) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "fr"));

  return (
    <ol className={`flex flex-col gap-2 ${large ? "text-3xl" : "text-lg"}`}>
      {ranked.map((player) => {
        const rank = ranked.findIndex((other) => other.total === player.total);
        const gained = roundPoints[player.id];
        return (
          <li
            key={player.id}
            className={`flex items-center gap-3 rounded-xl px-4 py-2 ${player.id === highlightId ? "bg-gold-300/20 ring-2 ring-gold-300" : "bg-pine-900/70"}`}
          >
            <span className="w-10 text-center tabular-nums" aria-label={`${rank + 1}e`}>
              {MEDALS[rank] ?? rank + 1}
            </span>
            <span className="flex-1 truncate">{player.name}</span>
            {gained ? <span className="text-gold-300">+{gained}</span> : null}
            <span className="font-bold tabular-nums">
              {player.total} pt{player.total > 1 ? "s" : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
