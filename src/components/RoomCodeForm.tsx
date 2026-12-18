"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { TextField } from "./TextField";

// Join a game by its code. playPath: the phone page of the game ("/play" or "/plateau/play").
export function RoomCodeForm({ playPath }: { playPath: string }) {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (code.length !== ROOM_CODE_LENGTH) {
            setError(`Le code fait ${ROOM_CODE_LENGTH} lettres.`);
            return;
        }
        router.push(`${playPath}/${code}`);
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
