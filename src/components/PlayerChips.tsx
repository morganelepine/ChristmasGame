import type { Presence } from "@/hooks/usePresence";
import { countOf, plural } from "@/lib/format";
import { AnswerChipList } from "./AnswerChip";

export const connectedLabel = (count: number) =>
    `${countOf(count, "joueur·euse", "joueur·euse·s")} ${plural(count, "connecté·e", "connecté·e·s")}`;

// Who plays, and who has already answered (answered: their ids), on the phones.
export function PlayerChips({
    players,
    hostId,
    answered = new Set(),
    presence,
}: {
    players: { id: string; name: string }[];
    hostId: string | null;
    answered?: ReadonlySet<string>;
    presence: Presence;
}) {
    return (
        <AnswerChipList
            label="Joueur·euse·s"
            size="phone"
            centered
            items={players.map((player) => {
                const done = answered.has(player.id);
                const absent = !done && presence.isAbsent(player.id);
                return {
                    id: player.id,
                    done,
                    dimmed: absent,
                    label: (
                        <>
                            {player.name}
                            {player.id === hostId && " ~ hôte·sse"}
                            {absent && " ~ absent·e"}
                            {done && (
                                <span className="sr-only"> : a répondu</span>
                            )}
                        </>
                    ),
                };
            })}
        />
    );
}
