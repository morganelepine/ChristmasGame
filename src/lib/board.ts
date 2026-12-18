import {
    BOARD,
    IMPOSTOR_SECONDS,
    LIST_SECONDS,
    MIME_SECONDS,
} from "@/data/board";
import type { Review } from "./scoring";
import {
    activeSpace,
    nextFateCard,
    nextChallenge,
    type ChallengeKind,
    nextQuestionId,
    type GiftChange,
    type QuestionKind,
    isPerPlayer,
} from "./boardRules";
import type { BoardPlayer, BoardRoom, BoardStatus } from "./boardTypes";
import { GameError } from "./room";
import { ensureUserId, getSupabase } from "./supabase";

type DbError = { code?: string; message: string };

// Same convention as room.ts: GA001 carries a message written for the players.
function fail(error: DbError, messages: Record<string, string> = {}): never {
    if (error.code === "GA001") throw new GameError(error.message);
    throw new GameError(
        messages[error.code ?? ""] ?? `Erreur : ${error.message}`,
    );
}

async function rpc(name: string, params: Record<string, unknown>) {
    const { data, error } = await getSupabase().rpc(name, params);
    if (error) fail(error);
    return data;
}

// Moves the room on only if it is still where this screen saw it (double clicks).
async function update(
    room: BoardRoom,
    from: BoardStatus,
    changes: Partial<BoardRoom>,
) {
    const { error } = await getSupabase()
        .from("board_rooms")
        .update(changes)
        .eq("id", room.id)
        .eq("status", from)
        .eq("turn", room.turn);
    if (error) fail(error);
}

export async function createBoardRoom(): Promise<BoardRoom> {
    await ensureUserId();
    return (await rpc("board_create_room", {
        p_board_size: BOARD.length,
    })) as BoardRoom;
}

export async function joinBoardRoom(
    roomId: string,
    name: string,
): Promise<BoardPlayer> {
    const { data, error } = await getSupabase().rpc("board_join_room", {
        p_room_id: roomId,
        p_name: name,
    });
    if (error)
        fail(error, { "23505": "Ce nom est déjà pris dans cette partie." });
    return data as BoardPlayer;
}

export const chooseTeam = (room: BoardRoom, team: number) =>
    rpc("board_choose_team", { p_room_id: room.id, p_team: team });

export async function setBoardTimer(room: BoardRoom, seconds: number) {
    await update(room, "lobby", { timer_seconds: seconds });
}

export async function setBoardMode(room: BoardRoom, solo: boolean) {
    await update(room, "lobby", { solo });
}

export async function setBoardGifts(room: BoardRoom, gifts: boolean) {
    await update(room, "lobby", { gifts });
}

export async function setBoardRounds(room: BoardRoom, rounds: number) {
    await update(room, "lobby", { rounds });
}

export const startBoardGame = (room: BoardRoom) =>
    rpc("board_start_game", { p_room_id: room.id, p_rounds: room.rounds });

export const rollDie = (room: BoardRoom) =>
    rpc("board_roll", { p_room_id: room.id, p_expected_turn: room.turn });

export const startQuestion = (room: BoardRoom, kind: QuestionKind) =>
    rpc("board_start_question", {
        p_room_id: room.id,
        p_expected_round: room.round,
        p_question_id: nextQuestionId(room, kind),
    });

const CHALLENGE_SECONDS: Record<ChallengeKind, number> = {
    mime: MIME_SECONDS,
    list: LIST_SECONDS,
    impostor: IMPOSTOR_SECONDS,
};

// The challenges share the server's "mime" status: a timer, then the host gives the result.
export const showChallengeResult = (room: BoardRoom, result: number) =>
    update(room, "mime", { status: "reveal", challenge_result: result });

export const startChallenge = (room: BoardRoom, kind: ChallengeKind) =>
    rpc("board_start_mime", {
        p_room_id: room.id,
        p_expected_round: room.round,
        p_question_id: nextChallenge(room, kind).id,
        p_seconds: CHALLENGE_SECONDS[kind],
    });

export async function submitBoardAnswer(
    room: BoardRoom,
    player: BoardPlayer,
    answer: { choice: number } | { most: string; least: string },
) {
    const { error } = await getSupabase()
        .from("board_answers")
        .insert({
            room_id: room.id,
            round: room.round,
            team: player.team,
            player_id: player.id,
            per_player: isPerPlayer(room),
            ...("choice" in answer
                ? { choice: answer.choice }
                : { most: answer.most.trim(), least: answer.least.trim() }),
        });
    if (error) {
        fail(error, {
            "23505": isPerPlayer(room)
                ? "Vous avez déjà voté."
                : "Votre équipe a déjà répondu.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        });
    }
}

// Esprit commun answers go through the host's review first, as in the card game.
export const closeBoardAnswers = (room: BoardRoom) =>
    update(room, "answering", {
        status: activeSpace(room) === "common" ? "grouping" : "reveal",
    });

export const updateBoardReview = (room: BoardRoom, review: Partial<Review>) =>
    update(room, "grouping", review);

export const showBoardScores = (room: BoardRoom) =>
    update(room, "grouping", { status: "reveal" });

export const drawFateCard = (room: BoardRoom) =>
    rpc("board_draw_fate", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_card: nextFateCard(room).id,
    });

export async function setGifts(room: BoardRoom, change: GiftChange) {
    if (!change.players.length) return;
    await rpc("board_set_gifts", {
        p_room_id: room.id,
        p_players: change.players,
        p_gifts: change.gifts,
    });
}

export async function freezeGift(player: BoardPlayer, frozenUntil: number) {
    const { error } = await getSupabase()
        .from("board_players")
        .update({ frozen_until: frozenUntil })
        .eq("id", player.id);
    if (error) fail(error);
}

// "Rennes en forme": the team rolls again at once, from its own phone or the host's.
export const rollAgain = (room: BoardRoom) =>
    rpc("board_roll_again", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
    });

// Cases won during this turn are added in the same server call that ends it.
export const nextTurn = (room: BoardRoom, positions: number[] | null = null) =>
    rpc("board_next_turn", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_positions: positions,
    });

export async function transferBoardHost(room: BoardRoom, playerId: string) {
    const { error } = await getSupabase()
        .from("board_rooms")
        .update({ host_player_id: playerId })
        .eq("id", room.id);
    if (error) fail(error);
}

// Back to the lobby with the same players and teams; gifts stay where they are.
export const restartBoardGame = (room: BoardRoom) =>
    rpc("board_restart_game", { p_room_id: room.id });

export async function endBoardGame(room: BoardRoom) {
    await update(room, room.status, { status: "ended" });
}
