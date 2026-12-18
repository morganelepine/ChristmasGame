import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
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
    start: "bg-paper text-ink",
    quiz: "bg-sky text-ink",
    common: "bg-yellow text-ink",
    who: "bg-pine text-white",
    fate: "bg-pink text-ink",
    mime: "bg-olive text-ink",
    list: "bg-lavender text-white",
    impostor: "bg-red text-white",
};

// One illustration per space, by index (files in public/illustrations, already resized to 256 px).
// Ordered so that none sits on a background of its own main colour.
const ILLUSTRATIONS = [
    56, 44, 54, 13, 33, 5, 45, 29, 39, 34, 24, 6, 22, 1, 23, 35, 2, 28, 17, 12,
    31, 20, 10, 40, 41, 27, 11, 48, 9, 47,
];

const PAWN_MAX = "2.5rem";
const PAWN_GAP = "0.25rem";
// Set by Pawns on the board; full size elsewhere (gift list).
const PAWN = `var(--pawn, ${PAWN_MAX})`;

// Pawns sharing a space shrink to fit it: as large as possible on a near-square grid, never above PAWN_MAX.
function pawnSize(count: number) {
    const columns = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / columns);
    const fit = (length: string, cells: number) =>
        `calc((${length} - ${cells - 1} * ${PAWN_GAP}) / ${cells})`;
    return {
        columns,
        size: `min(${PAWN_MAX}, ${fit("100cqw", columns)}, ${fit("100cqh", rows)})`,
    };
}

export function TeamPawn({ team }: { team: number }) {
    const name = useTeamLabel()(team);
    const { color } = TEAMS[team - 1];
    return (
        <span
            className="flex items-center justify-center rounded-full bg-white font-display text-ink shadow-lg"
            style={{
                width: PAWN,
                height: PAWN,
                borderColor: color,
                borderWidth: `calc(${PAWN} * 0.1)`,
                fontSize: `calc(${PAWN} * 0.5)`,
            }}
            aria-hidden
        >
            {name[0]}
        </span>
    );
}

function Pawns({ teams }: { teams: number[] }) {
    const { columns, size } = pawnSize(teams.length);
    return (
        // Size container: the pawns are measured against the room left under the label.
        <span className="grid min-h-0 w-full flex-1 [container-type:size]">
            <span
                className="grid place-content-center"
                style={
                    {
                        "--pawn": size,
                        gap: PAWN_GAP,
                        gridTemplateColumns: `repeat(${columns}, var(--pawn))`,
                    } as CSSProperties
                }
            >
                {teams.map((team) => (
                    <TeamPawn key={team} team={team} />
                ))}
            </span>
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
                            className={`relative flex flex-col items-center rounded-xl p-1.5 ${SPACE_STYLES[kind]} ${teams.includes(activeTeam ?? 0) ? "ring-4 ring-accent" : ""}`}
                            style={{ gridRow: row, gridColumn: column }}
                        >
                            <span className="text-center font-display text-lg">
                                {SPACE_LABELS[kind]}
                            </span>
                            {/* Pawns take the illustration's place so they stay visible. */}
                            {teams.length === 0 ? (
                                <Image
                                    src={`/illustrations/${ILLUSTRATIONS[index]}.webp`}
                                    alt=""
                                    width={256}
                                    height={256}
                                    unoptimized
                                    draggable={false}
                                    className="min-h-0 w-auto flex-1 object-contain pointer-events-none select-none"
                                />
                            ) : (
                                <Pawns teams={teams} />
                            )}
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
                className="flex min-h-0 flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl surface p-6 text-center"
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
