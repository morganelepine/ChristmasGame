"use client";

import { useSecondsLeft } from "@/hooks/useServerClock";

const SIZES = { tv: "size-48 text-8xl border-8", phone: "size-24 text-5xl border-4" } as const;

export function Countdown({ endsAt, offset, size }: { endsAt: string | null; offset: number; size: keyof typeof SIZES }) {
  const secondsLeft = useSecondsLeft(endsAt, offset);
  if (secondsLeft === null) return null;
  const urgent = secondsLeft <= 5;
  return (
    <div
      role="timer"
      aria-label={`${secondsLeft} secondes restantes`}
      className={`flex shrink-0 items-center justify-center rounded-full font-display tabular-nums ${SIZES[size]} ${urgent ? "timer-urgent border-berry-500 text-berry-500" : "border-gold-300 text-gold-300"}`}
    >
      {secondsLeft}
    </div>
  );
}
