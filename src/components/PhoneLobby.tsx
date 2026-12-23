import { connectedLabel, PlayerChips } from "./PlayerChips";
import { RoomQrCode } from "./RoomQrCode";
import type { Presence } from "@/hooks/usePresence";
import type { Game } from "@/lib/games";

// The games played alone have no shared screen: every phone shows how to join, so anyone
// can let a newcomer scan it.
export function PhoneLobby({
    game,
    code,
    players,
    hostId,
    presence,
}: {
    game: Game;
    code: string;
    players: { id: string; name: string }[];
    hostId: string | null;
    presence: Presence;
}) {
    return (
        <section
            aria-labelledby="phone-lobby-code"
            className="flex flex-col items-center gap-4"
        >
            <h2 id="phone-lobby-code" className="text-xl">
                Code de la partie{" "}
                <strong className="block font-display text-6xl tracking-widest text-accent">
                    {code}
                </strong>
            </h2>
            <p className="text-ink-muted">{connectedLabel(players.length)}</p>
            <PlayerChips
                players={players}
                hostId={hostId}
                presence={presence}
                size="phone"
                centered
            />
            <RoomQrCode game={game} code={code} size="phone" />
        </section>
    );
}
