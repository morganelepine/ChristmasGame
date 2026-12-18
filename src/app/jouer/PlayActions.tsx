"use client";

import { GameActions } from "@/components/GameActions";
import { createRoom } from "@/lib/room";

export function PlayActions({ siteHost }: { siteHost: string }) {
    return <GameActions game="card" siteHost={siteHost} create={createRoom} />;
}
