"use client";

import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { useAction } from "@/hooks/useAction";
import type { Presence } from "@/hooks/usePresence";
import { HostCandidates } from "./HostCandidates";

type Props = {
    hostId: string | null;
    players: { id: string; name: string }[];
    presence: Presence;
} & (
    | { transfer: (playerId: string) => Promise<unknown>; takeOver?: never }
    // Phones without a shared screen: this player takes the role.
    | { takeOver: () => Promise<unknown>; transfer?: never }
);

// When the host's phone is gone, the TV (or, without one, each phone) lets someone else
// take over the controls.
export function HostRescue({
    hostId,
    players,
    presence,
    transfer,
    takeOver,
}: Props) {
    const { run, busy, error } = useAction();
    if (!hostId || !presence.isAbsent(hostId)) return null;

    const candidates = players.filter(
        (player) => player.id !== hostId && presence.isOnline(player.id),
    );

    return (
        <section
            aria-labelledby="host-rescue-title"
            className="surface flex flex-col gap-3 rounded-2xl p-4"
        >
            <h2 id="host-rescue-title" className="text-2xl">
                L&apos;hôte·sse semble déconnecté·e
            </h2>
            {takeOver ? (
                <Button
                    variant="secondary"
                    pending={busy}
                    onClick={() => void run(takeOver)}
                >
                    Devenir l&apos;hôte·sse
                </Button>
            ) : candidates.length > 0 ? (
                <>
                    <p className="text-ink-muted">
                        Donner le rôle d&apos;hôte·sse à :
                    </p>
                    <HostCandidates
                        players={candidates}
                        busy={busy}
                        onGive={(playerId) =>
                            void run(() => transfer(playerId))
                        }
                    />
                </>
            ) : (
                <p className="text-ink-muted">
                    Aucun·e autre joueur·euse n&apos;est connecté·e pour le·la
                    remplacer.
                </p>
            )}
            <ErrorMessage message={error} />
        </section>
    );
}
