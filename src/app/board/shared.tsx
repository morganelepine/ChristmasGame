"use client";

import { createContext, use, type ReactNode } from "react";
import { SPACE_LABELS, TEAMS } from "@/data/board";
import {
    activeSpace,
    isSingleGame,
    commonMoves,
    impostorMoves,
    impostorOf,
    currentQuiz,
    listMoves,
    mimeMoves,
    quizMoves,
    whoMoves,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";

// Name shown for each pawn: the team name, or the player's name when everyone plays alone
// (up to 20 people without the board, more than there are team names).
const LabelsContext = createContext<(team: number) => string>(
    (team) => TEAMS[team - 1]?.name ?? "",
);

export function BoardLabels({
    room,
    players,
    children,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    children: ReactNode;
}) {
    const label = (team: number) =>
        (room.solo && players.find((player) => player.team === team)?.name) ||
        (TEAMS[team - 1]?.name ?? "");
    return <LabelsContext value={label}>{children}</LabelsContext>;
}

// Shown above a Coup du sort that did not come from the pawn's space.
export const FATE_REASONS = {
    vote: "La table a choisi",
    sack: "La hotte déborde !",
} as const;

export const useTeamLabel = () => use(LabelsContext);

export const gameLabel = (room: BoardRoom) =>
    room.game === "board" ? "Le plateau de Noël" : SPACE_LABELS[room.game];

// Without the board, the rewards are points instead of cases.
export const unitOf = (room: BoardRoom) =>
    isSingleGame(room) ? "point" : "case";

export function TeamName({ team }: { team: number }) {
    const label = useTeamLabel();
    return <strong className="font-semibold">{label(team)}</strong>;
}

// "Ana échange avec Ben", for a card that moved two gifts.
export const SwapNames = ({ moves }: { moves: { player: BoardPlayer }[] }) =>
    moves.length === 2 && (
        <p>
            {moves[0].player.name} échange avec {moves[1].player.name} !
        </p>
    );

// The choices of a team that won several games in a row (see StreakControls).
export const StreakReward = ({
    team,
    playerCount,
}: {
    team: number;
    playerCount: number;
}) => (
    <>
        <TeamName team={team} /> peut prendre le cadeau de son choix contre le
        sien{playerCount > 2 && ", ou faire tourner tous les cadeaux"}.
    </>
);

// Cases won by each team on the question being revealed.
export function roundMoves(
    room: BoardRoom,
    answers: BoardAnswer[],
    players: BoardPlayer[],
): number[] {
    const space = activeSpace(room);
    const result = room.challenge_result ?? 0;
    if (space === "impostor")
        return impostorMoves(
            room,
            impostorOf(room, players)?.team ?? null,
            result === 1,
        );
    if (space === "mime") return mimeMoves(room, result || null);
    if (space === "list") return listMoves(room, result);
    if (space === "common") return commonMoves(room, answers);
    if (space === "who") return whoMoves(room, answers);
    const question = currentQuiz(room);
    return question
        ? quizMoves(room, question, answers)
        : room.positions.map(() => 0);
}
