"use client";

import { useState } from "react";
import { CardCountField, defaultCardCount } from "@/components/CardCountField";
import { HostSetupFrame } from "@/components/HostSetupFrame";
import { SelectField } from "@/components/SelectField";
import { usePlayedCards } from "@/hooks/usePlayedCards";
import { cardsOf } from "@/data/cards";
import { joinRoom, setDeck, setTimer } from "@/lib/room";
import type { Player, Room } from "@/lib/types";
import { TIMER_OPTIONS } from "./HostControls";

export function HostSetupForm({
    room,
    players,
}: {
    room: Room;
    players: Player[];
}) {
    const total = cardsOf(room.game).length;
    const [count, setCount] = useState(() => defaultCardCount(total));
    const [seconds, setSeconds] = useState(room.timer_seconds);
    const { playedIds } = usePlayedCards();

    return (
        <HostSetupFrame
            taken={players.map((player) => player.name)}
            create={async (name) => {
                await joinRoom(room.id, name);
                await Promise.all([
                    setTimer(room, seconds),
                    setDeck(room, count, playedIds),
                ]);
            }}
            sharedScreen={false}
        >
            <SelectField
                label="Temps par carte"
                value={seconds}
                options={TIMER_OPTIONS}
                onChange={setSeconds}
            />
            <CardCountField total={total} value={count} onChange={setCount} />
        </HostSetupFrame>
    );
}
