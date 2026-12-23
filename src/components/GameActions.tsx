"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "@/hooks/useAction";
import { useLastGame } from "@/hooks/useLastGame";
import { creationScreen, roomPath, type Game } from "@/lib/games";
import { Button } from "./Button";
import { ErrorMessage } from "./ErrorMessage";
import { RoomCodeForm } from "./RoomCodeForm";

// Home page of a game: resume the last game, join one with its code, or create one.
// create comes from the page's own wrapper so each page only loads its game's code.
export function GameActions({
    game,
    siteHost,
    create,
}: {
    game: Game;
    siteHost: string;
    create: () => Promise<{ code: string }>;
}) {
    const router = useRouter();
    const { run, busy, error } = useAction();
    const lastGame = useLastGame(game);
    const screen = creationScreen(game);

    const onCreate = () =>
        void run(async () =>
            router.push(roomPath(game, screen, (await create()).code)),
        );

    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:gap-12">
            {lastGame && (
                <Link
                    href={roomPath(game, lastGame.screen, lastGame.code)}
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

            <RoomCodeForm game={game} />

            <div className="flex flex-col gap-3 border-t border-ink/15 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-12">
                {screen === "tv" ? (
                    <>
                        {/* Phones often open this page first, but the board starts on the big screen. */}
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
                    </>
                ) : (
                    <p className="text-ink-muted">
                        Sur votre téléphone, sans écran partagé : vous serez
                        l&apos;hôte·sse.
                    </p>
                )}
                <Button variant="secondary" pending={busy} onClick={onCreate}>
                    {busy ? (
                        "Création…"
                    ) : (
                        <>
                            Créer une partie
                            {screen === "tv" && (
                                <span className="md:hidden">
                                    {" "}
                                    sur cet écran
                                </span>
                            )}
                        </>
                    )}
                </Button>
                <ErrorMessage message={error} />
            </div>
        </div>
    );
}
