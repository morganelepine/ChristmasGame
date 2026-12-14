"use client";

import { useStoredValue } from "./useStoredValue";

// Remembers who this phone is, so a refresh or a locked screen doesn't create a new player.
export function usePlayerId(roomCode: string) {
    return useStoredValue(`christmas-game:player:${roomCode}`);
}
