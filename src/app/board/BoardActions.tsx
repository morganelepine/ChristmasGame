"use client";

import { GameActions } from "@/components/GameActions";
import { createBoardRoom } from "@/lib/board";
import type { BoardRoom } from "@/lib/boardTypes";

// Also used by Culture G, Mime, Cite 5 and Imposteur, played without the board.
export function BoardActions({
    game = "board",
    siteHost,
}: {
    game?: BoardRoom["game"];
    siteHost: string;
}) {
    return (
        <GameActions
            game={game}
            siteHost={siteHost}
            create={() => createBoardRoom(game)}
        />
    );
}
