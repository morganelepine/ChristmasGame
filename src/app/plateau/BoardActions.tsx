"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { createBoardRoom } from "@/lib/board";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room";

export function BoardActions() {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [codeError, setCodeError] = useState<string | null>(null);
    const { run, busy, error } = useAction();

    const onJoin = (event: FormEvent) => {
        event.preventDefault();
        if (code.length !== ROOM_CODE_LENGTH) {
            setCodeError(`Le code fait ${ROOM_CODE_LENGTH} lettres.`);
            return;
        }
        router.push(`/plateau/play/${code}`);
    };

    const onCreate = () =>
        void run(async () =>
            router.push(`/plateau/tv/${(await createBoardRoom()).code}`),
        );

    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:gap-12">
            <form onSubmit={onJoin} className="flex flex-col gap-3">
                <TextField
                    placeholder="Code de la partie"
                    value={code}
                    onChange={(event) => {
                        setCode(normalizeRoomCode(event.target.value));
                        setCodeError(null);
                    }}
                    maxLength={ROOM_CODE_LENGTH}
                    autoCapitalize="characters"
                    enterKeyHint="go"
                    className="text-center font-display text-3xl tracking-[0.4em] uppercase"
                />
                <Button type="submit">Rejoindre</Button>
                <ErrorMessage message={codeError} />
            </form>

            <div className="flex flex-col gap-3 border-t border-snow-300/20 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
                <p className="text-snow-300">
                    Sur l&apos;écran partagé (TV, ordinateur) :
                </p>
                <Button variant="secondary" pending={busy} onClick={onCreate}>
                    {busy ? "Création…" : "Créer une partie"}
                </Button>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
}
