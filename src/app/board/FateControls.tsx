"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { PLACEHOLDER_OPTION, SelectField } from "@/components/SelectField";
import type { Run } from "@/hooks/useAction";
import { freezeGift, nextTurn, rollAgain, setGifts } from "@/lib/board";
import {
    currentFateCard,
    frozenUntil,
    isFrozen,
    moveTeam,
    neighbor,
    randomOther,
    rotateGifts,
    swapGifts,
    swapTeams,
} from "@/lib/boardRules";
import type { BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import { useTeamLabel } from "./shared";

type Props = {
    room: BoardRoom;
    players: BoardPlayer[];
    run: Run;
    busy: boolean;
};

const playerOption = (player: BoardPlayer) => ({
    value: player.id,
    label: `${player.name} (cadeau n° ${player.gift})`,
});

export function FateControls({ room, players, run, busy }: Props) {
    const label = useTeamLabel();
    const card = currentFateCard(room);
    const team = room.active_team ?? 1;
    const turn = room.turn;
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
    const movable = (player: BoardPlayer) => !isFrozen(player, turn);
    const others = players.filter(
        (player) => player.id !== memberId && movable(player),
    );
    const target = others.find((player) => player.id === targetId);
    const second = others.find(
        (player) => player.id === secondId && player.id !== targetId,
    );

    // Gift changes first, then the turn ends in one server call (safe on double click).
    const finish = (before?: () => Promise<unknown>, positions?: number[]) =>
        void run(async () => {
            await before?.();
            await nextTurn(room, positions ?? null);
        });

    const memberPicker = members.length > 1 && (
        <SelectField
            label="Qui est visé·e dans l'équipe ?"
            value={memberId}
            options={members.map(playerOption)}
            onChange={setMemberId}
        />
    );
    const frozenNote = member && !movable(member) && (
        <p className="text-ink-muted">
            Le cadeau de {member.name} est gelé : il ne bouge pas.
        </p>
    );
    const choosePlayer = (
        label: string,
        value: string,
        set: (id: string) => void,
        exclude = "",
    ) => (
        <SelectField
            label={label}
            value={value}
            options={[
                PLACEHOLDER_OPTION,
                ...others
                    .filter((player) => player.id !== exclude)
                    .map(playerOption),
            ]}
            onChange={set}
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
            const other =
                member && neighbor(players, member, effect.side, turn);
            return (
                <>
                    {memberPicker}
                    {frozenNote}
                    {member && other && movable(member) && (
                        <p>
                            {member.name} échange avec {other.name}.
                        </p>
                    )}
                    <Button
                        pending={busy}
                        onClick={() =>
                            finish(() =>
                                member && other
                                    ? setGifts(
                                          room,
                                          swapGifts(member, other, turn),
                                      )
                                    : Promise.resolve(),
                            )
                        }
                    >
                        Appliquer et passer au tour suivant
                    </Button>
                </>
            );
        }
        case "rotateAll":
            return (
                <Button
                    pending={busy}
                    onClick={() =>
                        finish(() =>
                            setGifts(
                                room,
                                rotateGifts(players, effect.direction, turn),
                            ),
                        )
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
                    {frozenNote}
                    {choosePlayer(
                        effect.kind === "steal"
                            ? "Quel cadeau prendre ?"
                            : "Quel cadeau secouer ?",
                        targetId,
                        setTargetId,
                    )}
                    <Button
                        pending={busy}
                        disabled={!target || !member}
                        onClick={() =>
                            finish(() =>
                                setGifts(
                                    room,
                                    swapGifts(member!, target!, turn),
                                ),
                            )
                        }
                    >
                        Échanger et passer au tour suivant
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
                    {frozenNote}
                    <Button
                        pending={busy}
                        onClick={() =>
                            finish(async () => {
                                const other =
                                    member &&
                                    randomOther(players, member, turn);
                                if (member && other)
                                    await setGifts(
                                        room,
                                        swapGifts(member, other, turn),
                                    );
                            })
                        }
                    >
                        Tirer au sort et échanger
                    </Button>
                </>
            );
        case "swapTwoOthers":
            return (
                <>
                    {choosePlayer("Première personne", targetId, setTargetId)}
                    {choosePlayer(
                        "Deuxième personne",
                        secondId,
                        setSecondId,
                        targetId,
                    )}
                    <Button
                        pending={busy}
                        disabled={!target || !second}
                        onClick={() =>
                            finish(() =>
                                setGifts(
                                    room,
                                    swapGifts(target!, second!, turn),
                                ),
                            )
                        }
                    >
                        Échanger leurs cadeaux
                    </Button>
                </>
            );
        case "freeze":
            return (
                <>
                    {memberPicker}
                    <Button
                        pending={busy}
                        disabled={!member}
                        onClick={() =>
                            finish(() =>
                                freezeGift(
                                    member!,
                                    frozenUntil(room, effect.turns),
                                ),
                            )
                        }
                    >
                        Geler le cadeau
                    </Button>
                </>
            );
        case "move":
            return (
                <Button
                    pending={busy}
                    onClick={() =>
                        finish(
                            undefined,
                            moveTeam(room.positions, team, effect.steps),
                        )
                    }
                >
                    Déplacer le pion
                </Button>
            );
        case "moveOther":
        case "swapPositions":
            return (
                <>
                    {chooseTeam}
                    <Button
                        pending={busy}
                        onClick={() =>
                            finish(
                                undefined,
                                effect.kind === "moveOther"
                                    ? moveTeam(
                                          room.positions,
                                          targetTeam,
                                          effect.steps,
                                      )
                                    : swapTeams(
                                          room.positions,
                                          team,
                                          targetTeam,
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
