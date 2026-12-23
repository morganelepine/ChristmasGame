"use client";

import { useCallback, useMemo } from "react";
import { useStoredValue } from "./useStoredValue";

const KEY = "christmas-game:played-cards";

// Card id → ISO date of the last time it was played on this device.
export type PlayedCards = Record<string, string>;

function parse(raw: string | null): PlayedCards {
    try {
        return raw ? (JSON.parse(raw) as PlayedCards) : {};
    } catch {
        return {};
    }
}

// Kept on the host's phone so a later game with the same people can avoid repeats.
export function usePlayedCards() {
    const [raw, save] = useStoredValue(KEY);
    const played = useMemo(() => parse(raw), [raw]);
    // What the deck draws take.
    const playedIds = useMemo(() => new Set(Object.keys(played)), [played]);
    const markPlayed = useCallback(
        (cardId: string) => {
            const current = parse(localStorage.getItem(KEY));
            current[cardId] = new Date().toISOString();
            save(JSON.stringify(current));
        },
        [save],
    );
    return { playedIds, markPlayed };
}
