"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { createRoom, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room";

export function HomeActions() {
    const router = useRouter();
    const [code, setCode] = useState("");
    const { run, busy, error } = useAction();

    const onJoin = (event: FormEvent) => {
        event.preventDefault();
        router.push(`/play/${normalizeRoomCode(code)}`);
    };

    const onCreate = () =>
        void run(async () => router.push(`/tv/${(await createRoom()).code}`));

    return (
        <div className="flex w-full flex-col gap-8">
            <form onSubmit={onJoin} className="flex flex-col gap-3">
                <TextField
                    placeholder="Code de la partie"
                    value={code}
                    onChange={(event) =>
                        setCode(normalizeRoomCode(event.target.value))
                    }
                    maxLength={ROOM_CODE_LENGTH}
                    autoCapitalize="characters"
                    enterKeyHint="go"
                    className="text-center font-display text-3xl tracking-[0.4em] uppercase"
                />
                <Button
                    type="submit"
                    disabled={code.length !== ROOM_CODE_LENGTH}
                >
                    Rejoindre
                </Button>
            </form>

            <div className="flex flex-col gap-3 border-t border-snow-300/20 pt-8">
                <p className="text-snow-300">
                    Sur l&apos;écran partagé (TV, ordinateur) :
                </p>
                <Button variant="secondary" disabled={busy} onClick={onCreate}>
                    {busy ? "Création…" : "Créer une partie"}
                </Button>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
}
