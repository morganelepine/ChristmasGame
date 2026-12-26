"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { SelectField } from "@/components/SelectField";
import type { Run } from "@/hooks/useAction";
import { nextTurn, rollAgain, setGifts } from "@/lib/board";
import {
    currentFateCard,
    drawnGiftChange,
    moveTeam,
    neighbor,
    randomOther,
    rotateGifts,
    swapGifts,
    type GiftChange,
} from "@/lib/boardRules";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { MemberField, PlayerField, SwapPreview } from "./GiftFields";
import { useTeamLabel } from "./shared";

type Props = {
    room: BoardRoom;
    players: BoardPlayer[];
    run: Run;
    busy: boolean;
};

export function FateControls({ room, players, run, busy }: Props) {
    const label = useTeamLabel();
    const card = currentFateCard(room);
    const team = room.active_team ?? 1;
    const members = players.filter((player) => player.team === team);
    const [memberId, setMemberId] = useState(members[0]?.id ?? "");
    const [targetId, setTargetId] = useState("");
    const [secondId, setSecondId] = useState("");
    const otherTeams = room.positions
        .map((_, i) => i + 1)
        .filter((other) => other !== team);
    const [targetTeam, setTargetTeam] = useState(otherTeams[0] ?? 1);

    if (!card) return null;
    const { effect } = card;
    const member = players.find((player) => player.id === memberId);
    const others = players.filter((player) => player.id !== memberId);
    const target = others.find((player) => player.id === targetId);
    const second = others.find(
        (player) => player.id === secondId && player.id !== targetId,
    );

    const finish = (positions?: number[]) =>
        void run(() => nextTurn(room, positions ?? null));
    // The turn waits, so that everyone sees who swapped with whom.
    const moveGifts = (change: GiftChange) =>
        void run(() =>
            change.players.length ? setGifts(room, change) : nextTurn(room),
        );

    if (room.gift_moves.length)
        return (
            <Button pending={busy} onClick={() => finish()}>
                Tour suivant
            </Button>
        );

    const memberPicker = (
        <MemberField
            players={members}
            value={memberId}
            onChange={setMemberId}
        />
    );
    const chooseTeam = (
        <SelectField
            label={room.solo ? "Qui ?" : "Quelle équipe ?"}
            value={targetTeam}
            options={otherTeams.map((other) => ({
                value: other,
                label: label(other),
            }))}
            onChange={setTargetTeam}
        />
    );

    switch (effect.kind) {
        case "swapNeighbor": {
            const other = member && neighbor(players, member, effect.side);
            return (
                <>
                    {memberPicker}
                    <SwapPreview a={member} b={other} />
                    <Button
                        pending={busy}
                        disabled={!member || !other}
                        onClick={() => moveGifts(swapGifts(member!, other!))}
                    >
                        Échanger
                    </Button>
                </>
            );
        }
        case "rotateAll":
            return (
                <Button
                    pending={busy}
                    onClick={() =>
                        moveGifts(rotateGifts(players, effect.steps))
                    }
                >
                    Faire tourner les cadeaux
                </Button>
            );
        case "steal":
        case "shakeThenSwap":
            return (
                <>
                    {memberPicker}
                    <PlayerField
                        label={
                            effect.kind === "steal"
                                ? "Quel cadeau prendre ?"
                                : "Quel cadeau secouer ?"
                        }
                        players={others}
                        value={targetId}
                        onChange={setTargetId}
                    />
                    <SwapPreview a={member} b={target} />
                    <Button
                        pending={busy}
                        disabled={!target || !member}
                        onClick={() => moveGifts(swapGifts(member!, target!))}
                    >
                        Échanger
                    </Button>
                    {effect.kind === "shakeThenSwap" && (
                        <Button
                            variant="secondary"
                            pending={busy}
                            onClick={() => finish()}
                        >
                            Garder son cadeau
                        </Button>
                    )}
                </>
            );
        case "swapRandom":
            return (
                <>
                    {memberPicker}
                    <Button
                        pending={busy}
                        disabled={!member}
                        onClick={() => {
                            const other = randomOther(players, member!);
                            moveGifts(swapGifts(member!, other ?? member!));
                        }}
                    >
                        Tirer au sort et échanger
                    </Button>
                </>
            );
        case "swapTwoOthers":
            return (
                <>
                    <PlayerField
                        label="Première personne"
                        players={others}
                        value={targetId}
                        onChange={setTargetId}
                    />
                    <PlayerField
                        label="Deuxième personne"
                        players={others.filter(
                            (player) => player.id !== targetId,
                        )}
                        value={secondId}
                        onChange={setSecondId}
                    />
                    <SwapPreview a={target} b={second} />
                    <Button
                        pending={busy}
                        disabled={!target || !second}
                        onClick={() => moveGifts(swapGifts(target!, second!))}
                    >
                        Échanger leurs cadeaux
                    </Button>
                </>
            );
        case "shuffleAll":
        case "swapPairs":
        case "swapExtremes":
        case "swapTeams":
        case "collide": {
            const change = drawnGiftChange(room, players);
            return (
                <Button
                    pending={busy}
                    disabled={!change}
                    onClick={() => moveGifts(change!)}
                >
                    Échanger les cadeaux
                </Button>
            );
        }
        case "move":
            return (
                <Button
                    pending={busy}
                    onClick={() =>
                        finish(moveTeam(room.positions, team, effect.steps))
                    }
                >
                    Déplacer le pion
                </Button>
            );
        case "moveOther":
            return (
                <>
                    {chooseTeam}
                    <Button
                        pending={busy}
                        onClick={() =>
                            finish(
                                moveTeam(
                                    room.positions,
                                    targetTeam,
                                    effect.steps,
                                ),
                            )
                        }
                    >
                        Appliquer et passer au tour suivant
                    </Button>
                </>
            );
        case "rollAgain":
            return (
                <Button
                    pending={busy}
                    onClick={() => void run(() => rollAgain(room))}
                >
                    Relancer le dé
                </Button>
            );
    }
}
