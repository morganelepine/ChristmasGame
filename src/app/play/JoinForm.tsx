"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { randomNickname } from "@/lib/nicknames";
import { joinRoom } from "@/lib/room";
import type { Player, Room } from "@/lib/types";

type Props = {
    room: Room;
    players: Player[];
    onJoined: (playerId: string) => void;
};

export function JoinForm({ room, players, onJoined }: Props) {
    const [name, setName] = useState("");
    const { run, busy, error } = useAction();
    const taken = players.map((player) => player.name);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        const finalName = name.trim() || randomNickname(taken);
        void run(async () => onJoined((await joinRoom(room.id, finalName)).id));
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">
                Rejoindre la partie &quot;{room.code}&quot;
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
                🎲 Proposer un surnom
            </Button>
            <Button type="submit" disabled={busy}>
                {busy ? "Connexion…" : "Rejoindre"}
            </Button>
            <ErrorMessage message={error} />
        </form>
    );
}
