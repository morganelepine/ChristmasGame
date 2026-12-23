"use client";

import { useEffect } from "react";
import { unlockAudio, unlockAudioOnFirstGesture } from "@/lib/sound";

// On the board's TV: on at first, it can be turned off. Phones tick without it: their
// volume turns it down.
export function SoundToggle({
    enabled,
    onChange,
}: {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}) {
    useEffect(unlockAudioOnFirstGesture, []);
    return (
        <button
            type="button"
            aria-pressed={enabled}
            onClick={() => {
                unlockAudio();
                onChange(!enabled);
            }}
            className="surface fixed right-6 bottom-6 z-10 min-h-11 rounded-full px-4 text-lg focus-visible:outline-3 focus-visible:outline-accent"
        >
            Tic-tac du chrono : {enabled ? "activé" : "coupé"}
        </button>
    );
}
