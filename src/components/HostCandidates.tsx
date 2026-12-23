"use client";

import { Button } from "./Button";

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
    hostId,
    busy,
    onGive,
}: {
    players: Candidate[];
    hostId: string | null;
    busy: boolean;
    onGive: (playerId: string) => void;
}) {
    const others = players.filter((player) => player.id !== hostId);
    if (others.length === 0) return null;
    return (
        <details className="surface rounded-3xl">
            <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Donner le rôle d&apos;hôte·sse
            </summary>
            <div className="mt-3">
                <HostCandidates players={others} busy={busy} onGive={onGive} />
            </div>
        </details>
    );
}
