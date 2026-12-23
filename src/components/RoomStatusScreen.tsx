import type { RoomLoadState } from "@/hooks/useRealtimeRoom";
import type { Game } from "@/lib/games";
import { RoomCodeForm } from "./RoomCodeForm";
import { TextLink } from "./TextLink";

// Shared fallback for every state of a room except "ready", in every game. The game is
// only known once the room is loaded: retryGame is any game of the screen's engine
// (they share their phone pages), to type the code again on a phone.
export function RoomStatusScreen({
    state,
    retryGame,
}: {
    state: RoomLoadState;
    retryGame?: Game;
}) {
    return (
        <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            {state.status === "loading" && (
                <p className="text-xl">Chargement…</p>
            )}
            {state.status === "notfound" && (
                <>
                    <h1 className="text-2xl font-bold">Partie introuvable</h1>
                    <p>Vérifiez le code de la partie.</p>
                    {retryGame && (
                        <div className="w-full max-w-xs">
                            <RoomCodeForm game={retryGame} />
                        </div>
                    )}
                </>
            )}
            {state.status === "error" && (
                <>
                    <h1 className="text-2xl font-bold">Connexion impossible</h1>
                    <p role="alert">{state.message}</p>
                </>
            )}
            {state.status !== "loading" && (
                <TextLink href="/">Accueil</TextLink>
            )}
        </main>
    );
}
