"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { NameField } from "@/components/NameField";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import { randomNickname } from "@/lib/nicknames";
import { joinRoom, setDeck, setTimer } from "@/lib/room";
import type { Player, Room } from "@/lib/types";
import { CardPicker } from "./CardPicker";
import { TIMER_OPTIONS } from "./HostControls";

// First phone to scan the TV's QR code: settings are kept here until "Créer la partie",
// then the TV shows the QR code for the other players.
export function HostSetupForm({
    room,
    players,
}: {
    room: Room;
    players: Player[];
}) {
    const [name, setName] = useState("");
    const [deck, setDeckIds] = useState(room.deck);
    const [seconds, setSeconds] = useState(room.timer_seconds);
    const { played } = usePlayedCards();
    const { run, busy, error } = useAction();
    const taken = players.map((player) => player.name);

    // Joining first makes this phone the host, allowed to save the settings.
    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (busy) return;
        void run(async () => {
            await joinRoom(room.id, name.trim() || randomNickname(taken));
            await Promise.all([setTimer(room, seconds), setDeck(room, deck)]);
        });
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold">Vous êtes l&apos;hôte·sse</h1>
            <p className="text-ink-muted">
                Réglez la partie, puis créez-la : la TV affichera le QR code
                pour les autres joueur·euse·s.
            </p>
            <NameField value={name} onChange={setName} taken={taken} />
            <SelectField
                label="Temps par carte"
                value={seconds}
                options={TIMER_OPTIONS}
                onChange={setSeconds}
            />
            <CardPicker
                deck={deck}
                onChange={setDeckIds}
                played={played}
                busy={busy}
            />
            <Button type="submit" pending={busy} disabled={deck.length === 0}>
                {busy ? "Création…" : "Créer la partie"}
            </Button>
            <ErrorMessage message={error} />
        </form>
    );
}
