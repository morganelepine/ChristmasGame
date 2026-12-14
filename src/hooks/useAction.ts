"use client";

import { useCallback, useState } from "react";
import { GameError } from "@/lib/room";

export function useAction() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
            return true;
        } catch (caught) {
            setError(
                caught instanceof GameError
                    ? caught.message
                    : "Une erreur est survenue, réessayez.",
            );
            return false;
        } finally {
            setBusy(false);
        }
    }, []);

    return { run, busy, error };
}
