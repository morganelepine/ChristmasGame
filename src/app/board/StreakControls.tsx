"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import type { Run } from "@/hooks/useAction";
import { spendStreak } from "@/lib/board";
import { rotateGifts, swapGifts, type GiftChange } from "@/lib/boardRules";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { MemberField, PlayerField, SwapPreview } from "./GiftFields";

// Reward for several games won in a row: the team picks how the gifts move.
export function StreakControls({
    room,
    team,
    players,
    run,
    busy,
}: {
    room: BoardRoom;
    team: number;
    players: BoardPlayer[];
    run: Run;
    busy: boolean;
}) {
    const members = players.filter((player) => player.team === team);
    const [memberId, setMemberId] = useState(members[0]?.id ?? "");
    const [targetId, setTargetId] = useState("");
    const member = members.find((player) => player.id === memberId);
    const others = players.filter((player) => player.id !== memberId);
    const target = others.find((player) => player.id === targetId);
    const spend = (change: GiftChange) =>
        void run(() => spendStreak(room, team, change));

    return (
        <>
            <MemberField
                players={members}
                value={memberId}
                onChange={setMemberId}
            />
            <PlayerField
                label="Quel cadeau prendre ?"
                players={others}
                value={targetId}
                onChange={setTargetId}
            />
            <SwapPreview a={member} b={target} />
            <Button
                pending={busy}
                disabled={!member || !target}
                onClick={() => spend(swapGifts(member!, target!))}
            >
                Prendre ce cadeau contre le sien
            </Button>
            {/* With two people, both directions are the swap above. */}
            {players.length > 2 && (
                <>
                    <Button
                        pending={busy}
                        onClick={() => spend(rotateGifts(players, 1))}
                    >
                        Tous les cadeaux vers la gauche
                    </Button>
                    <Button
                        pending={busy}
                        onClick={() => spend(rotateGifts(players, -1))}
                    >
                        Tous les cadeaux vers la droite
                    </Button>
                </>
            )}
            <Button
                variant="secondary"
                pending={busy}
                onClick={() => spend({ players: [], gifts: [] })}
            >
                Ne rien changer
            </Button>
        </>
    );
}
