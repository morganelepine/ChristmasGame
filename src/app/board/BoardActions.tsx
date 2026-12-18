"use client";

import { GameActions } from "@/components/GameActions";
import { createBoardRoom } from "@/lib/board";

export function BoardActions({ siteHost }: { siteHost: string }) {
    return (
        <GameActions
            game="board"
            siteHost={siteHost}
            create={createBoardRoom}
        />
    );
}
