import { spaceAt, BOARD } from "@/data/board";
import {
    nextFateCard,
    nextQuestionId,
    type GiftChange,
    type QuestionKind,
} from "./boardRules";
import type { BoardPlayer, BoardRoom, BoardStatus } from "./boardTypes";
import { GameError } from "./room";
import type { Review } from "./scoring";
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

export const startBoardGame = (room: BoardRoom, rounds: number) =>
    rpc("board_start_game", { p_room_id: room.id, p_rounds: rounds });

export const rollDie = (room: BoardRoom) =>
    rpc("board_roll", { p_room_id: room.id, p_expected_turn: room.turn });

export const startQuestion = (room: BoardRoom, kind: QuestionKind) =>
    rpc("board_start_question", {
        p_room_id: room.id,
        p_expected_round: room.round,
        p_question_id: nextQuestionId(room, kind),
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
            ...("choice" in answer
                ? { choice: answer.choice }
                : { most: answer.most.trim(), least: answer.least.trim() }),
        });
    if (error) {
        fail(error, {
            "23505": "Votre équipe a déjà répondu.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        });
    }
}

// Esprit commun answers go through the host's review first, like in the card game.
export const closeBoardAnswers = (room: BoardRoom) =>
    update(room, "answering", {
        status:
            room.active_team &&
            spaceAt(room.positions[room.active_team - 1]) === "common"
                ? "grouping"
                : "reveal",
    });

export const showBoardResults = (room: BoardRoom) =>
    update(room, "grouping", { status: "reveal" });

export async function updateBoardReview(
    room: BoardRoom,
    review: Partial<Review>,
) {
    const { error } = await getSupabase()
        .from("board_rooms")
        .update(review)
        .eq("id", room.id);
    if (error) fail(error);
}

export const drawFateCard = (room: BoardRoom) =>
    update(room, "landed", {
        status: "fate",
        fate_card: nextFateCard(room).id,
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

export const rollAgain = (room: BoardRoom) =>
    update(room, "fate", { status: "rolling", fate_card: null });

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
