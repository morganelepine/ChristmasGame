"use client";

import { useState } from "react";
import { HostSetupFrame } from "@/components/HostSetupFrame";
import { SelectField } from "@/components/SelectField";
import { useAction } from "@/hooks/useAction";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import { joinRoom, setDeck, setTimer } from "@/lib/room";
import type { Player, Room } from "@/lib/types";
import { CardPicker } from "./CardPicker";
import { TIMER_OPTIONS } from "./HostControls";

export function HostSetupForm({
    room,
    players,
}: {
    room: Room;
    players: Player[];
}) {
    const [deck, setDeckIds] = useState(room.deck);
    const [seconds, setSeconds] = useState(room.timer_seconds);
    const { played } = usePlayedCards();
    const action = useAction();

    return (
        <HostSetupFrame
            taken={players.map((player) => player.name)}
            create={async (name) => {
                await joinRoom(room.id, name);
                await Promise.all([
                    setTimer(room, seconds),
                    setDeck(room, deck),
                ]);
            }}
            action={action}
            canCreate={deck.length > 0}
        >
            <SelectField
                label="Temps par carte"
                value={seconds}
                options={TIMER_OPTIONS}
                onChange={setSeconds}
            />
            <CardPicker
                game={room.game}
                deck={deck}
                onChange={setDeckIds}
                played={played}
                busy={action.busy}
            />
        </HostSetupFrame>
    );
}
