"use client";

import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "christmas-game:storage";

function subscribe(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(CHANGE_EVENT, onChange);
    };
}

// localStorage value, null during server rendering (no hydration mismatch).
export function useStoredValue(key: string) {
    const value = useSyncExternalStore(
        subscribe,
        () => localStorage.getItem(key),
        () => null,
    );
    const save = useCallback(
        (next: string) => {
            if (localStorage.getItem(key) === next) return;
            localStorage.setItem(key, next);
            window.dispatchEvent(new Event(CHANGE_EVENT));
        },
        [key],
    );
    return [value, save] as const;
}
