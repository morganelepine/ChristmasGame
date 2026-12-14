"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";

// Phones drop their connection when the screen locks: only call someone absent
// after this long, so a quick look away doesn't count.
const ABSENT_AFTER_MS = 30_000;
const TICK_MS = 5_000;

export type Presence = {
    // Initial presence state received (before that, nobody is known to be online).
    synced: boolean;
    isOnline: (playerId: string) => boolean;
    isAbsent: (playerId: string) => boolean;
};

// Who is connected right now, through Supabase Realtime Presence.
// Pass playerId to announce this device as that player; the TV only listens.
export function usePresence(
    roomId: string | undefined,
    playerId: string | null,
): Presence {
    const [online, setOnline] = useState<ReadonlySet<string>>(new Set());
    const [lastSeen, setLastSeen] = useState<Record<string, number>>({});
    const [syncedAt, setSyncedAt] = useState<number | null>(null);
    const [now, setNow] = useState(0);

    useEffect(() => {
        if (!roomId) return;
        const supabase = getSupabase();
        const channel = supabase.channel(`presence:${roomId}`, {
            config: { presence: { key: playerId ?? "" } },
        });
        channel
            .on("presence", { event: "sync" }, () => {
                const keys = new Set(
                    Object.keys(channel.presenceState()).filter(Boolean),
                );
                const seenAt = Date.now();
                setOnline(keys);
                setLastSeen((previous) => {
                    const next = { ...previous };
                    for (const key of keys) next[key] = seenAt;
                    return next;
                });
                setSyncedAt((previous) => previous ?? seenAt);
            })
            .subscribe((status) => {
                if (status === "SUBSCRIBED" && playerId) {
                    void channel.track({ online_at: new Date().toISOString() });
                }
            });
        return () => {
            void supabase.removeChannel(channel);
        };
    }, [roomId, playerId]);

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), TICK_MS);
        return () => clearInterval(timer);
    }, []);

    return useMemo(
        () => ({
            synced: syncedAt !== null,
            isOnline: (id) => online.has(id),
            isAbsent: (id) =>
                syncedAt !== null &&
                !online.has(id) &&
                now - (lastSeen[id] ?? syncedAt) >= ABSENT_AFTER_MS,
        }),
        [online, lastSeen, syncedAt, now],
    );
}
