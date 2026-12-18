import type { RoomLoadState } from "@/hooks/useRealtimeRoom";
import { TextLink } from "./TextLink";

// Shared fallback for every state of a room except "ready", in every game: the game is
// only known once the room is loaded, so the link goes back to the home page.
export function RoomStatusScreen({ state }: { state: RoomLoadState }) {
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
                <TextLink href="/">Accueil</TextLink>
            )}
        </main>
    );
}
