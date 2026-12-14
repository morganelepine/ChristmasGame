"use client";

import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useAction } from "@/hooks/useAction";
import type { Presence } from "@/hooks/usePresence";
import { transferHost } from "@/lib/room";
import type { Player, Room } from "@/lib/types";

type Props = { room: Room; players: Player[]; presence: Presence };

// When the host's phone is gone, the TV lets someone else take over the controls.
export function HostRescue({ room, players, presence }: Props) {
    const { run, busy, error } = useAction();
    const hostId = room.host_player_id;
    if (!hostId || !presence.isAbsent(hostId)) return null;

    const candidates = players.filter(
        (player) => player.id !== hostId && presence.isOnline(player.id),
    );
    const giveHost = (player: Player) => {
        if (window.confirm(`Donner le rôle d'hôte·sse à ${player.name} ?`))
            void run(() => transferHost(room, player.id));
    };

    return (
        <section
            aria-labelledby="host-rescue-title"
            className="surface fixed bottom-6 left-6 z-10 flex max-w-xl flex-col gap-3 rounded-2xl p-4"
        >
            <h2 id="host-rescue-title" className="text-2xl">
                L&apos;hôte·sse semble déconnecté·e
            </h2>
            {candidates.length > 0 ? (
                <>
                    <p className="text-snow-300">
                        Donner le rôle d&apos;hôte·sse à :
                    </p>
                    <ul className="flex flex-wrap gap-2">
                        {candidates.map((player) => (
                            <li key={player.id}>
                                <Button
                                    variant="secondary"
                                    pending={busy}
                                    onClick={() => giveHost(player)}
                                >
                                    {player.name}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                <p className="text-snow-300">
                    Aucun·e autre joueur·euse n&apos;est connecté·e pour le·la
                    remplacer.
                </p>
            )}
            <ErrorMessage message={error} />
        </section>
    );
}
