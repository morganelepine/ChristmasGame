"use client";

import { useSecondsLeft } from "@/hooks/useServerClock";

const SIZES = { tv: "size-32 text-5xl", phone: "size-16 text-2xl" } as const;

export function Countdown({ endsAt, offset, size }: { endsAt: string | null; offset: number; size: keyof typeof SIZES }) {
  const secondsLeft = useSecondsLeft(endsAt, offset);
  if (secondsLeft === null) return null;
  const urgent = secondsLeft <= 5;
  return (
    <div
      role="timer"
      aria-label={`${secondsLeft} secondes restantes`}
      className={`flex shrink-0 items-center justify-center rounded-full border-4 font-display tabular-nums ${SIZES[size]} ${urgent ? "border-berry-500 text-berry-500" : "border-gold-300 text-gold-300"}`}
    >
      {secondsLeft}
    </div>
  );
}
