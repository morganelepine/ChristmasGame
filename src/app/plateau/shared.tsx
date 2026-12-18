"use client";

import { createContext, use, type ReactNode } from "react";
import { TEAMS } from "@/data/board";
import {
    activeSpace,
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

// Name shown for each pawn: the team name, or the player's name when everyone plays alone.
const LabelsContext = createContext<string[]>(TEAMS.map((team) => team.name));

export function BoardLabels({
    room,
    players,
    children,
}: {
    room: BoardRoom;
    players: BoardPlayer[];
    children: ReactNode;
}) {
    const labels = TEAMS.map(
        (team, i) =>
            (room.solo &&
                players.find((player) => player.team === i + 1)?.name) ||
            team.name,
    );
    return <LabelsContext value={labels}>{children}</LabelsContext>;
}

export function useTeamLabel() {
    const labels = use(LabelsContext);
    return (team: number) => labels[team - 1];
}

// French singular below 2: "0 case", "1 case", "2 cases".
export { cases } from "@/data/board";

export function TeamName({ team }: { team: number }) {
    const label = useTeamLabel();
    return <strong className="font-semibold">{label(team)}</strong>;
}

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
