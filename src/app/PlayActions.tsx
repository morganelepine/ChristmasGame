"use client";

import { GameActions } from "@/components/GameActions";
import type { CardType } from "@/data/cards";
import { createRoom } from "@/lib/room";

export function PlayActions({
    game,
    siteHost,
}: {
    game: CardType;
    siteHost: string;
}) {
    return (
        <GameActions
            game={game}
            siteHost={siteHost}
            create={() => createRoom(game)}
        />
    );
}
