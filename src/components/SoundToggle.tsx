"use client";

import { unlockAudio } from "@/lib/sound";

export function SoundToggle({
    enabled,
    onChange,
}: {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={enabled}
            onClick={() => {
                unlockAudio();
                onChange(!enabled);
            }}
            className="surface fixed right-6 bottom-6 z-10 min-h-11 rounded-full px-4 text-lg focus-visible:outline-3 focus-visible:outline-gold-300"
        >
            Son {enabled ? "activé" : "coupé"}
        </button>
    );
}
