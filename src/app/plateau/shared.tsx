import { TEAMS } from "@/data/board";
import {
    activeSpace,
    commonMoves,
    currentQuiz,
    quizMoves,
} from "@/lib/boardRules";
import type { BoardAnswer, BoardRoom } from "@/lib/boardTypes";

export function TeamName({ team }: { team: number }) {
    const { name, color } = TEAMS[team - 1];
    return (
        <strong className="font-semibold" style={{ color }}>
            {name}
        </strong>
    );
}

// Cases won by each team on the question being revealed.
export function roundMoves(room: BoardRoom, answers: BoardAnswer[]): number[] {
    if (activeSpace(room) === "common") return commonMoves(room, answers);
    const question = currentQuiz(room);
    return question
        ? quizMoves(room, question, answers)
        : room.positions.map(() => 0);
}
