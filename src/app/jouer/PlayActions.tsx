"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { RoomCodeForm } from "@/components/RoomCodeForm";
import { useAction } from "@/hooks/useAction";
import { useLastGame } from "@/hooks/useLastGame";
import { createRoom } from "@/lib/room";

export function PlayActions({ siteHost }: { siteHost: string }) {
    const router = useRouter();
    const { run, busy, error } = useAction();
    const lastGame = useLastGame();

    const onCreate = () =>
        void run(async () => router.push(`/tv/${(await createRoom()).code}`));

    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:gap-12">
            {lastGame && (
                <Link
                    href={`/${lastGame.screen}/${lastGame.code}`}
                    className="surface md:col-span-2 flex min-h-12 flex-col items-center rounded-2xl px-6 py-3 text-center text-lg font-semibold focus-visible:outline-3 focus-visible:outline-accent"
                >
                    Reprendre la partie{" "}
                    <span className="font-display text-3xl tracking-widest text-accent">
                        {lastGame.code}
                    </span>
                    {lastGame.screen === "tv" && (
                        <span className="text-sm font-normal text-ink-muted">
                            sur l&apos;écran partagé
                        </span>
                    )}
                </Link>
            )}

            <RoomCodeForm playPath="/play" />

            <div className="flex flex-col gap-3 border-t border-ink/15 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
                {/* Phones often open this page first, but the game starts on the big screen. */}
                <p className="text-lg md:hidden">
                    Pour créer une partie, ouvrez{" "}
                    <strong className="break-words text-accent">
                        {siteHost}
                    </strong>{" "}
                    sur une TV ou un ordinateur.
                </p>
                <p className="hidden text-ink-muted md:block">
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
