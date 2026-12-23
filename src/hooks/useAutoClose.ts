"use client";

import { useEffect } from "react";

// Leaves room for answers sent at the last moment.
export const CLOSE_DELAY_MS = 1000;

type AnsweringRoom = { status: string; round_ends_at: string | null };

// Closes the answers shortly after everyone has answered or the time is up, in both games.
// close() must only move a room still in "answering" on: several screens may call it.
// Pass room = null on screens that must not close the answers.
export function useAutoClose<Room extends AnsweringRoom>(
    room: Room | null,
    everyoneAnswered: boolean,
    offset: number,
    close: (room: Room) => Promise<unknown>,
) {
    useEffect(() => {
        if (room?.status !== "answering" || !room.round_ends_at) return;
        const delay = everyoneAnswered
            ? CLOSE_DELAY_MS
            : new Date(room.round_ends_at).getTime() -
              offset -
              Date.now() +
              CLOSE_DELAY_MS;
        const timer = setTimeout(
            () => void close(room).catch(() => {}),
            Math.max(0, delay),
        );
        return () => clearTimeout(timer);
    }, [room, everyoneAnswered, offset, close]);
}
