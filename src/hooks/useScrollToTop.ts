"use client";

import { useEffect } from "react";

// Each phase replaces the screen's content but keeps the scroll: back to the top, where
// the new phase starts (e.g. after « Tirer la carte » pressed at the bottom).
export function useScrollToTop(phase: string | null) {
    useEffect(() => {
        if (phase !== null) window.scrollTo({ top: 0 });
    }, [phase]);
}
