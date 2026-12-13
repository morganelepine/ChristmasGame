"use client";

import { useCallback, useSyncExternalStore } from "react";

const CHANGE_EVENT = "christmas-game:player";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// Remembers who this phone is, so a refresh or a locked screen doesn't create a new player.
export function usePlayerId(roomCode: string) {
  const key = `christmas-game:player:${roomCode}`;
  const playerId = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const savePlayerId = useCallback(
    (id: string) => {
      localStorage.setItem(key, id);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key],
  );
  return [playerId, savePlayerId] as const;
}
