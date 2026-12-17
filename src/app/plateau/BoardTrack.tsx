import type { ReactNode } from "react";
import { BOARD, SPACE_LABELS, TEAMS, type SpaceKind } from "@/data/board";
import { useTeamLabel } from "./shared";

const COLUMNS = 10;
const ROWS = BOARD.length / 2 - COLUMNS + 2;

// Spaces run clockwise around the grid from the top-left corner.
function cellOf(index: number): { row: number; column: number } {
    const right = COLUMNS + ROWS - 2;
    const bottom = right + COLUMNS - 1;
    if (index < COLUMNS) return { row: 1, column: index + 1 };
    if (index < right) return { row: index - COLUMNS + 2, column: COLUMNS };
    if (index <= bottom)
        return { row: ROWS, column: COLUMNS - (index - right) };
    return { row: ROWS - (index - bottom), column: 1 };
}

const SPACE_STYLES: Record<SpaceKind, string> = {
    start: "bg-snow-50 text-pine-950",
    quiz: "bg-gold-300 text-pine-950",
    common: "bg-pine-700 text-snow-50",
    fate: "bg-berry-600 text-white",
};

export function TeamPawn({ team }: { team: number }) {
    const name = useTeamLabel()(team);
    const { color } = TEAMS[team - 1];
    return (
        <span
            className="flex size-9 items-center justify-center rounded-full border-2 border-pine-950 font-display text-xl text-pine-950 shadow-lg"
            style={{ backgroundColor: color }}
            aria-hidden
        >
            {name[0]}
        </span>
    );
}

type Props = {
    positions: number[];
    activeTeam: number | null;
    children: ReactNode;
};

export function BoardTrack({ positions, activeTeam, children }: Props) {
    const label = useTeamLabel();
    return (
        <div
            className="grid h-full gap-1.5"
            style={{
                gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))`,
            }}
        >
            <ol aria-label="Plateau" className="contents">
                {BOARD.map((kind, index) => {
                    const { row, column } = cellOf(index);
                    const teams = positions
                        .map((position, i) => ({ team: i + 1, position }))
                        .filter(
                            ({ position }) => position % BOARD.length === index,
                        )
                        .map(({ team }) => team);
                    return (
                        <li
                            key={index}
                            className={`relative flex flex-col justify-between rounded-xl p-1.5 ${SPACE_STYLES[kind]} ${teams.includes(activeTeam ?? 0) ? "ring-4 ring-snow-50" : ""}`}
                            style={{ gridRow: row, gridColumn: column }}
                        >
                            <span className="text-sm leading-tight font-semibold">
                                {SPACE_LABELS[kind]}
                            </span>
                            <span className="flex flex-wrap gap-1">
                                {teams.map((team) => (
                                    <TeamPawn key={team} team={team} />
                                ))}
                            </span>
                            {teams.length > 0 && (
                                <span className="sr-only">
                                    {teams.map(label).join(", ")}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
            <div
                className="flex min-h-0 flex-col gap-4 overflow-hidden rounded-2xl surface p-6"
                style={{
                    gridRow: `2 / ${ROWS}`,
                    gridColumn: `2 / ${COLUMNS}`,
                }}
            >
                {children}
            </div>
        </div>
    );
}
