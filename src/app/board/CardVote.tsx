"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ChoiceField } from "@/components/ChoiceField";
import type { Run } from "@/hooks/useAction";
import { voteForCard } from "@/lib/board";
import { voteCards } from "@/lib/boardRules";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";

// The whole table picks the next Coup du sort, one vote per person.
export function CardVote({
    room,
    me,
    players,
    run,
    busy,
}: {
    room: BoardRoom;
    me: BoardPlayer;
    players: BoardPlayer[];
    run: Run;
    busy: boolean;
}) {
    const [choice, setChoice] = useState<number | null>(null);
    const cards = voteCards(room, players.length);
    if (me.vote !== null)
        return (
            <div className="flex flex-col gap-2 rounded-2xl surface p-5">
                <p className="font-semibold text-accent">Vote enregistré</p>
                <p>
                    Vous avez choisi <strong>{cards[me.vote]?.title}</strong>.
                </p>
            </div>
        );
    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (choice !== null) void run(() => voteForCard(room, choice));
    };
    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <ChoiceField
                label="Quel Coup du sort pour toute la table ?"
                hint="La carte la plus choisie est jouée. Le vote est définitif."
                layout="list"
                value={choice}
                options={cards.map((card, i) => ({
                    value: i,
                    label: `${card.title} : ${card.text}`,
                }))}
                onChange={setChoice}
            />
            <Button type="submit" pending={busy} disabled={choice === null}>
                {busy ? "Envoi…" : "Valider mon vote"}
            </Button>
        </form>
    );
}
