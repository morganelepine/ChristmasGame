"use client";

import { ErrorMessage } from "@/components/ErrorMessage";
import { useAction } from "@/hooks/useAction";
import type { Presence } from "@/hooks/usePresence";
import { HostCandidates } from "../play/HostCandidates";

type Props = {
    hostId: string | null;
    players: { id: string; name: string }[];
    presence: Presence;
    transfer: (playerId: string) => Promise<unknown>;
};

// When the host's phone is gone, the TV lets someone else take over the controls.
export function HostRescue({ hostId, players, presence, transfer }: Props) {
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
            {candidates.length > 0 ? (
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
