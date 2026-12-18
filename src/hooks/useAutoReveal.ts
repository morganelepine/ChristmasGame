"use client";

import { closeAnswers } from "@/lib/room";
import { useAutoClose } from "./useAutoClose";
import type { Presence } from "./usePresence";
import type { RoomState } from "./useRoom";

// Run by the TV and the host's phone; closeAnswers() is idempotent so both can do it.
// Absent players (phone off for a while) are not waited for.
export function useAutoReveal(
    state: RoomState,
    offset: number,
    enabled: boolean,
    presence: Presence,
) {
    const ready = enabled && state.status === "ready";
    const answered = new Set(
        ready ? state.answers.map((answer) => answer.player_id) : [],
    );
    const everyoneAnswered =
        ready &&
        state.answers.length > 0 &&
        state.players.every(
            (player) => answered.has(player.id) || presence.isAbsent(player.id),
        );
    useAutoClose(
        ready ? state.room : null,
        everyoneAnswered,
        offset,
        closeAnswers,
    );
}
