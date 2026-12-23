"use client";

import { useEffect } from "react";
import type { RealtimeRoomState } from "./useRealtimeRoom";

// Each phase replaces the screen's content but keeps the scroll: back to the top, where
// the new phase starts (e.g. after « Tirer la carte » pressed at the bottom).
// step: what moves the game on within a status (the card, the turn).
export function useScrollToTop<Room extends { status: string }>(
    state: RealtimeRoomState<Room, unknown, unknown>,
    step: (room: Room) => number,
) {
    const phase =
        state.status === "ready"
            ? `${state.room.status}:${step(state.room)}`
            : null;
    useEffect(() => {
        if (phase !== null) window.scrollTo({ top: 0 });
    }, [phase]);
}
