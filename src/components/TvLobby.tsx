import type { ReactNode } from "react";
import type { Game } from "@/lib/games";
import { RoomQrCode } from "./RoomQrCode";

// Lobby of the shared screen, in both games: the QR code is first for the host, then for the others.
export function TvLobby({
    game,
    code,
    title,
    hostJoined,
    joinHint,
    children,
}: {
    game: Game;
    code: string;
    title: string;
    hostJoined: boolean;
    // After the code, e.g. where to type it.
    joinHint?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-1 items-center justify-center gap-20">
            <RoomQrCode game={game} code={code} forHost={!hostJoined} />
            <div className="flex max-h-full max-w-2xl flex-col gap-8">
                <h1 className="text-7xl font-bold">{title}</h1>
                {hostJoined ? (
                    <p className="text-3xl">
                        Scannez le QR code ou entrez le code{" "}
                        <strong className="font-display text-7xl tracking-widest text-accent">
                            {code}
                        </strong>
                        {joinHint}
                    </p>
                ) : (
                    <>
                        <p className="text-4xl">
                            <strong className="text-accent">Hôte·sse</strong>,
                            scanne ce QR code pour créer la partie.
                        </p>
                        <p className="text-2xl text-ink-muted">
                            Les autres joueur·euse·s pourront rejoindre juste
                            après.
                        </p>
                    </>
                )}
                {children}
            </div>
        </div>
    );
}
