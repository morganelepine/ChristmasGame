"use client";

import { useEffect } from "react";
import { closeAnswers } from "@/lib/room";
import type { Presence } from "./usePresence";
import type { RoomState } from "./useRoom";

const REVEAL_DELAY_MS = 1000;

// Run by the TV and the host's phone; closeAnswers() is idempotent so both can do it.
// Absent players (phone off for a while) are not waited for.
export function useAutoReveal(
    state: RoomState,
    offset: number,
    enabled: boolean,
    presence: Presence,
) {
    useEffect(() => {
        if (!enabled || state.status !== "ready") return;
        const { room, players, answers } = state;
        if (room.status !== "answering" || !room.round_ends_at) return;

        const answered = new Set(answers.map((answer) => answer.player_id));
        const everyoneAnswered =
            answers.length > 0 &&
            players.every(
                (player) =>
                    answered.has(player.id) || presence.isAbsent(player.id),
            );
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
    }, [state, offset, enabled, presence]);
}
