"use client";

import { Button } from "@/components/Button";
import { JoinNameForm } from "@/components/JoinNameForm";
import { useAction } from "@/hooks/useAction";
import { joinRoom, requestClaim } from "@/lib/room";
import type { Presence } from "@/hooks/usePresence";
import type { Player, Room } from "@/lib/types";
import { HostSetupForm } from "./HostSetupForm";

type Props = {
    room: Room;
    players: Player[];
    presence: Presence;
    userId: string;
};

export function JoinForm({ room, players, presence, userId }: Props) {
    // Only players whose device is gone can be taken over, not someone still playing.
    const offlinePlayers = presence.synced
        ? players.filter((player) => !presence.isOnline(player.id))
        : [];
    const claimed = players.find((player) => player.claimed_by === userId);
    const action = useAction();
    const { run, busy } = action;

    // The first person to sign up becomes the host and sets the game up.
    if (room.host_player_id === null)
        return <HostSetupForm room={room} players={players} />;

    return (
        <JoinNameForm
            code={room.code}
            taken={players.map((player) => player.name)}
            join={(name) => joinRoom(room.id, name)}
            action={action}
        >
            {offlinePlayers.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-ink/15 pt-5">
                    <p className="text-ink-muted">
                        Déjà dans la partie ? Touchez votre nom pour la
                        reprendre. L&apos;hôte·sse devra accepter.
                    </p>
                    <ul className="flex flex-wrap gap-2">
                        {offlinePlayers.map((player) => (
                            <li key={player.id}>
                                <Button
                                    variant="secondary"
                                    pending={busy}
                                    onClick={() =>
                                        void run(() => requestClaim(player.id))
                                    }
                                >
                                    {player.name}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <p role="status" className="text-accent">
                {claimed &&
                    `Demande envoyée pour « ${claimed.name} » : en attente d'un accord sur le téléphone de l'hôte·sse…`}
            </p>
        </JoinNameForm>
    );
}
