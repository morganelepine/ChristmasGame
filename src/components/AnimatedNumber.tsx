"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const DURATION_MS = 900;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export function AnimatedNumber({ value }: { value: number }) {
    const [display, setDisplay] = useState(value);
    const from = useRef(value);

    useEffect(() => {
        const start = from.current;
        from.current = value;
        if (start === value) return;
        const duration = prefersReducedMotion() ? 0 : DURATION_MS;
        const startedAt = performance.now();
        let frame = 0;
        const tick = (now: number) => {
            const progress = duration
                ? Math.min(1, (now - startedAt) / duration)
                : 1;
            setDisplay(Math.round(start + (value - start) * easeOut(progress)));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [value]);

    return <>{display}</>;
}
