"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useAction } from "@/hooks/useAction";
import { Button } from "./Button";
import { Confetti } from "./Confetti";
import { ErrorMessage } from "./ErrorMessage";
import { TextLink } from "./TextLink";

// End screen shared by the card game and the board engine, on phones.
export function GameOver({
    won,
    homeHref,
    replay,
    replayLabel = "Rejouer avec les mêmes joueur·euse·s",
    children,
}: {
    won: boolean;
    homeHref: string;
    // Given to the host only.
    replay?: () => Promise<unknown>;
    replayLabel?: string;
    children: ReactNode;
}) {
    const { run, busy, error } = useAction();

    return (
        <>
            {won && (
                <div className="pop-in flex flex-col items-center gap-2">
                    <Image
                        src="/illustrations/38.webp"
                        alt=""
                        width={256}
                        height={256}
                        unoptimized
                        className="w-28"
                    />
                    <p className="font-display text-4xl text-accent">
                        Vous avez gagné !
                    </p>
                    <Confetti />
                </div>
            )}
            <h1 className="text-3xl font-bold">Classement final</h1>
            {children}
            {replay ? (
                <Button pending={busy} onClick={() => void run(replay)}>
                    {replayLabel}
                </Button>
            ) : (
                <p className="text-ink-muted">
                    L&apos;hôte·sse peut relancer une partie.
                </p>
            )}
            <ErrorMessage message={error} />
            <TextLink href={homeHref}>Quitter la partie</TextLink>
        </>
    );
}
