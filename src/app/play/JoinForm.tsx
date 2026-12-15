"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { randomNickname } from "@/lib/nicknames";
import { joinRoom, requestClaim } from "@/lib/room";
import type { Presence } from "@/hooks/usePresence";
import type { Player, Room } from "@/lib/types";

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
    const [name, setName] = useState("");
    const { run, busy, error } = useAction();
    // The first person to sign up becomes the host.
    const willHost = room.host_player_id === null;
    const taken = players.map((player) => player.name);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        const finalName = name.trim() || randomNickname(taken);
        void run(() => joinRoom(room.id, finalName));
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">
                {willHost ? "Créer" : "Rejoindre"} la partie &quot;{room.code}
                &quot;
            </h1>
            <TextField
                label="Votre prénom"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={30}
                enterKeyHint="go"
            />
            <Button
                variant="secondary"
                onClick={() => setName(randomNickname(taken))}
            >
                Proposer un surnom
            </Button>
            <Button type="submit" pending={busy}>
                {busy
                    ? "Connexion…"
                    : willHost
                      ? "Créer la partie"
                      : "Rejoindre"}
            </Button>
            <ErrorMessage message={error} />

            {offlinePlayers.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-snow-300/20 pt-5">
                    <p className="text-snow-300">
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
            <p role="status" className="text-gold-300">
                {claimed &&
                    `Demande envoyée pour « ${claimed.name} » : en attente d'un accord sur le téléphone de l'hôte·sse…`}
            </p>
        </form>
    );
}
