"use client";

import { Button } from "@/components/Button";

type Candidate = { id: string; name: string };

// Shared by both games: the host's phone and the TV (when the host is gone).
export function HostCandidates({
    players,
    busy,
    onGive,
}: {
    players: Candidate[];
    busy: boolean;
    onGive: (playerId: string) => void;
}) {
    return (
        <ul className="flex flex-wrap gap-2">
            {players.map((player) => (
                <li key={player.id}>
                    <Button
                        variant="secondary"
                        pending={busy}
                        onClick={() => {
                            if (
                                window.confirm(
                                    `Donner le rôle d'hôte·sse à ${player.name} ?`,
                                )
                            )
                                onGive(player.id);
                        }}
                    >
                        {player.name}
                    </Button>
                </li>
            ))}
        </ul>
    );
}

// Folded away on the host's phone: handing over the role is rare.
export function GiveHostRole({
    players,
    busy,
    onGive,
}: {
    players: Candidate[];
    busy: boolean;
    onGive: (playerId: string) => void;
}) {
    if (players.length === 0) return null;
    return (
        <details className="surface rounded-2xl p-4">
            <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Donner le rôle d&apos;hôte·sse
            </summary>
            <div className="mt-3">
                <HostCandidates players={players} busy={busy} onGive={onGive} />
            </div>
        </details>
    );
}
