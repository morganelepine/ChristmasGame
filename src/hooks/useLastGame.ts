"use client";

import { useEffect } from "react";
import { creationScreen, type Game, type Screen } from "@/lib/games";
import { useStoredValue } from "./useStoredValue";

// One per game, so each home page offers its own game back. The first ones keep their
// original names so games already stored are still offered.
const KEYS: Record<Game, string> = {
    common: "christmas-game:last-game",
    board: "christmas-game:last-board-game",
    who: "christmas-game:last-who-game",
    quiz: "christmas-game:last-quiz-game",
    mime: "christmas-game:last-mime-game",
    list: "christmas-game:last-list-game",
    impostor: "christmas-game:last-impostor-game",
};

export type LastGame = { screen: Screen; code: string };

// Last game opened on this device, offered on the game's home page after an accidental close.
export function useLastGame(game: Game): LastGame | null {
    const [value] = useStoredValue(KEYS[game]);
    const [screen, code] = value?.split(":") ?? [];
    // A game played alone stored on a shared screen dates from before they were phone-only.
    return (screen === "play" ||
        (screen === "tv" && creationScreen(game) === "tv")) &&
        code
        ? { screen, code }
        : null;
}

export function useRememberGame(
    game: Game,
    screen: Screen,
    code: string,
    enabled: boolean,
) {
    const [, save] = useStoredValue(KEYS[game]);
    useEffect(() => {
        if (enabled) save(`${screen}:${code}`);
    }, [screen, code, enabled, save]);
}
