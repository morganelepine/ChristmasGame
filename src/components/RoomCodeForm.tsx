"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { roomPath, type Game } from "@/lib/games";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { TextField } from "./TextField";

// Join a game by its code, on this phone.
export function RoomCodeForm({ game }: { game: Game }) {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (code.length !== ROOM_CODE_LENGTH) {
            setError(`Le code fait ${ROOM_CODE_LENGTH} lettres.`);
            return;
        }
        router.push(roomPath(game, "play", code));
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
            <TextField
                placeholder="Code de la partie"
                value={code}
                onChange={(event) => {
                    setCode(normalizeRoomCode(event.target.value));
                    setError(null);
                }}
                maxLength={ROOM_CODE_LENGTH}
                autoCapitalize="characters"
                enterKeyHint="go"
                className="text-center font-display text-3xl tracking-[0.4em] uppercase"
            />
            <Button type="submit">Rejoindre</Button>
            <ErrorMessage message={error} />
        </form>
    );
}
