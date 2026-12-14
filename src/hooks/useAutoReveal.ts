"use client";

import { useEffect } from "react";
import { closeAnswers } from "@/lib/room";
import type { RoomState } from "./useRoom";

const REVEAL_DELAY_MS = 1000;

// Run by the TV and the host's phone; closeAnswers() is idempotent so both can do it.
export function useAutoReveal(
    state: RoomState,
    offset: number,
    enabled: boolean,
) {
    useEffect(() => {
        if (!enabled || state.status !== "ready") return;
        const { room, players, answers } = state;
        if (room.status !== "answering" || !room.round_ends_at) return;

        const everyoneAnswered =
            players.length > 0 && answers.length >= players.length;
        const delay = everyoneAnswered
            ? REVEAL_DELAY_MS
            : new Date(room.round_ends_at).getTime() -
              offset -
              Date.now() +
              REVEAL_DELAY_MS;
        const timer = setTimeout(
            () => void closeAnswers(room).catch(() => {}),
            Math.max(0, delay),
        );
        return () => clearTimeout(timer);
    }, [state, offset, enabled]);
}
