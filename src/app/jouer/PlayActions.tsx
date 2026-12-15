"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextField } from "@/components/TextField";
import { useAction } from "@/hooks/useAction";
import { useLastGame } from "@/hooks/useLastGame";
import { createRoom, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/room";

export function PlayActions({ siteHost }: { siteHost: string }) {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [codeError, setCodeError] = useState<string | null>(null);
    const { run, busy, error } = useAction();
    const lastGame = useLastGame();

    const onJoin = (event: FormEvent) => {
        event.preventDefault();
        if (code.length !== ROOM_CODE_LENGTH) {
            setCodeError(`Le code fait ${ROOM_CODE_LENGTH} lettres.`);
            return;
        }
        router.push(`/play/${code}`);
    };

    const onCreate = () =>
        void run(async () => router.push(`/tv/${(await createRoom()).code}`));

    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:gap-12">
            {lastGame && (
                <Link
                    href={`/${lastGame.screen}/${lastGame.code}`}
                    className="surface md:col-span-2 flex min-h-12 flex-col items-center rounded-2xl px-6 py-3 text-center text-lg font-semibold focus-visible:outline-3 focus-visible:outline-gold-300"
                >
                    Reprendre la partie{" "}
                    <span className="font-display text-3xl tracking-widest text-gold-300">
                        {lastGame.code}
                    </span>
                    {lastGame.screen === "tv" && (
                        <span className="text-sm font-normal text-snow-300">
                            sur l&apos;écran partagé
                        </span>
                    )}
                </Link>
            )}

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
                {/* Phones often open this page first, but the game starts on the big screen. */}
                <p className="text-lg md:hidden">
                    Pour créer une partie, ouvrez{" "}
                    <strong className="break-words text-gold-300">
                        {siteHost}
                    </strong>{" "}
                    sur une TV ou un ordinateur.
                </p>
                <p className="hidden text-snow-300 md:block">
                    Sur l&apos;écran partagé (TV, ordinateur) :
                </p>
                <Button variant="secondary" pending={busy} onClick={onCreate}>
                    {busy ? (
                        "Création…"
                    ) : (
                        <>
                            Créer une partie
                            <span className="md:hidden"> sur cet écran</span>
                        </>
                    )}
                </Button>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
}
