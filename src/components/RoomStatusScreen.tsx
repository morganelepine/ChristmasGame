import type { RoomState } from "@/hooks/useRoom";
import { TextLink } from "./TextLink";

// Shared fallback for every state of useRoom except "ready".
export function RoomStatusScreen({
    state,
}: {
    state: Exclude<RoomState, { status: "ready" }>;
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
                <TextLink href="/jouer">Retour</TextLink>
            )}
        </main>
    );
}
