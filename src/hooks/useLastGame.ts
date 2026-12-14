"use client";

import { useEffect } from "react";
import { useStoredValue } from "./useStoredValue";

const KEY = "christmas-game:last-game";

export type Screen = "tv" | "play";
export type LastGame = { screen: Screen; code: string };

// Last game opened on this device, offered on the home page after an accidental close.
export function useLastGame(): LastGame | null {
    const [value] = useStoredValue(KEY);
    const [screen, code] = value?.split(":") ?? [];
    return (screen === "tv" || screen === "play") && code
        ? { screen, code }
        : null;
}

export function useRememberGame(
    screen: Screen,
    code: string,
    enabled: boolean,
) {
    const [, save] = useStoredValue(KEY);
    useEffect(() => {
        if (enabled) save(`${screen}:${code}`);
    }, [screen, code, enabled, save]);
}
