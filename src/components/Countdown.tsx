"use client";

import { createContext, use, useEffect } from "react";
import { useSecondsLeft } from "@/hooks/useServerClock";
import { playTick } from "@/lib/sound";

const SIZES = {
    tv: "size-48 text-8xl border-8",
    phone: "size-24 text-5xl border-4",
} as const;

const URGENT_SECONDS = 5;

// The last seconds tick: always on the phones, the board's TV has a toggle.
export const TickingContext = createContext(true);

type Props = {
    endsAt: string | null;
    offset: number;
    size: keyof typeof SIZES;
};

export function Countdown({ endsAt, offset, size }: Props) {
    const secondsLeft = useSecondsLeft(endsAt, offset);
    const ticking = use(TickingContext);

    useEffect(() => {
        if (
            ticking &&
            secondsLeft !== null &&
            secondsLeft >= 1 &&
            secondsLeft <= URGENT_SECONDS
        ) {
            playTick(secondsLeft % 2 === 1);
        }
    }, [secondsLeft, ticking]);

    if (secondsLeft === null) return null;
    const urgent = secondsLeft <= URGENT_SECONDS;
    return (
        <div
            role="timer"
            aria-label={`${secondsLeft} secondes restantes`}
            className={`flex shrink-0 items-center justify-center rounded-full font-display tabular-nums ${SIZES[size]} ${urgent ? "timer-urgent border-red bg-red text-white" : "border-accent text-accent"}`}
        >
            {secondsLeft}
        </div>
    );
}
