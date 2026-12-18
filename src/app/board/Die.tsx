import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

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
                className="fill-white stroke-ink stroke-[1.5]"
            />
            {PIPS[value]?.map(([column, row]) => (
                <circle
                    key={`${column}-${row}`}
                    cx={column * 10}
                    cy={row * 10}
                    r="3.5"
                    className="fill-red"
                />
            ))}
        </svg>
    );
}

const ROLL_MS = 1200;
const FACE_MS = 90;

// Shows random faces while tumbling, then settles on `value` (keeps rolling while it is unknown).
export function RollingDie({
    value,
    className = "",
}: {
    value?: number;
    className?: string;
}) {
    const [face, setFace] = useState(value ?? 5);
    const [settled, setSettled] = useState(false);
    // Only rendered once the room has loaded, so reading this during render can't mismatch the server HTML.
    const still = prefersReducedMotion();

    useEffect(() => {
        if (still) return;
        const tumble = setInterval(
            () => setFace(1 + Math.floor(Math.random() * 6)),
            FACE_MS,
        );
        if (!value) return () => clearInterval(tumble);
        const settle = setTimeout(() => {
            clearInterval(tumble);
            setSettled(true);
        }, ROLL_MS);
        return () => {
            clearInterval(tumble);
            clearTimeout(settle);
        };
    }, [value, still]);

    const done = value !== undefined && (settled || still);
    return (
        <DieFace
            value={done ? value : face}
            className={`${done ? "" : value ? "die-roll" : "die-roll-loop"} ${className}`}
        />
    );
}
