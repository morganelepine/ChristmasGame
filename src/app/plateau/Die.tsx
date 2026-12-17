const PIPS: Record<number, [number, number][]> = {
    1: [[2, 2]],
    2: [
        [1, 1],
        [3, 3],
    ],
    3: [
        [1, 1],
        [2, 2],
        [3, 3],
    ],
    4: [
        [1, 1],
        [3, 1],
        [1, 3],
        [3, 3],
    ],
    5: [
        [1, 1],
        [3, 1],
        [2, 2],
        [1, 3],
        [3, 3],
    ],
    6: [
        [1, 1],
        [3, 1],
        [1, 2],
        [3, 2],
        [1, 3],
        [3, 3],
    ],
};

// Decorative: the value is always written next to it.
export function DieFace({
    value,
    className = "",
}: {
    value: number;
    className?: string;
}) {
    return (
        <svg
            viewBox="0 0 40 40"
            aria-hidden="true"
            className={`size-24 drop-shadow-lg ${className}`}
        >
            <rect
                x="1"
                y="1"
                width="38"
                height="38"
                rx="8"
                className="fill-snow-50"
            />
            {PIPS[value]?.map(([column, row]) => (
                <circle
                    key={`${column}-${row}`}
                    cx={column * 10}
                    cy={row * 10}
                    r="3.5"
                    className="fill-berry-600"
                />
            ))}
        </svg>
    );
}
