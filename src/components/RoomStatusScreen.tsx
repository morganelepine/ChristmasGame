import type { RoomLoadState } from "@/hooks/useRealtimeRoom";
import { GAME_PATHS, type Game } from "@/lib/games";
import { TextLink } from "./TextLink";

// Shared fallback for every state of a room except "ready", in every game.
// game: null for the card screens, which only learn their game once the room is loaded.
export function RoomStatusScreen({
    state,
    game,
}: {
    state: RoomLoadState;
    game: Game | null;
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
                </>
            )}
            {state.status === "error" && (
                <>
                    <h1 className="text-2xl font-bold">Connexion impossible</h1>
                    <p role="alert">{state.message}</p>
                </>
            )}
            {state.status !== "loading" && (
                <TextLink href={game ? GAME_PATHS[game].home : "/"}>
                    Retour
                </TextLink>
            )}
        </main>
    );
}
