"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

// Offset between this device's clock and the server's, so every screen shows the same countdown.
export function useServerOffset(): number {
    const [offset, setOffset] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const sentAt = Date.now();
        void getSupabase()
            .rpc("server_now")
            .then(({ data }) => {
                if (cancelled || !data) return;
                const receivedAt = Date.now();
                setOffset(
                    new Date(data as string).getTime() -
                        (sentAt + receivedAt) / 2,
                );
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return offset;
}

export function useSecondsLeft(
    endsAt: string | null,
    offset: number,
): number | null {
    // Kept with the end time it was computed for: on the first render of the next
    // round, the previous round's 0 must not be read as "time is up".
    const [left, setLeft] = useState<{
        endsAt: string;
        seconds: number;
    } | null>(null);

    useEffect(() => {
        if (!endsAt) return;
        const end = new Date(endsAt).getTime();
        const tick = () => {
            const seconds = Math.max(
                0,
                Math.ceil((end - Date.now() - offset) / 1000),
            );
            // Same object between two seconds: no re-render at each 250 ms tick.
            setLeft((previous) =>
                previous?.endsAt === endsAt && previous.seconds === seconds
                    ? previous
                    : { endsAt, seconds },
            );
        };
        const timer = setInterval(tick, 250);
        const first = setTimeout(tick, 0);
        return () => {
            clearInterval(timer);
            clearTimeout(first);
        };
    }, [endsAt, offset]);

    return endsAt && left?.endsAt === endsAt ? left.seconds : null;
}
