import {
    BOARD,
    IMPOSTOR_SECONDS,
    LIST_SECONDS,
    MIME_SECONDS,
    type CardKind,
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
import { execute, rpc } from "./db";
import { ensureUserId, getSupabase } from "./supabase";

// Moves the room on only if it is still where this screen saw it (double clicks).
const update = (
    room: BoardRoom,
    from: BoardStatus,
    changes: Partial<BoardRoom>,
) =>
    execute(
        getSupabase()
            .from("board_rooms")
            .update(changes)
            .eq("id", room.id)
            .eq("status", from)
            .eq("turn", room.turn),
    );

export async function createBoardRoom(
    game: BoardRoom["game"] = "board",
): Promise<BoardRoom> {
    await ensureUserId();
    return rpc<BoardRoom>("board_create_room", {
        p_board_size: BOARD.length,
        p_game: game,
    });
}

// Single games: the chosen cards, already in play order.
export const setBoardDeck = (room: BoardRoom, deck: string[]) =>
    update(room, "lobby", { deck });

export const joinBoardRoom = (roomId: string, name: string) =>
    rpc<BoardPlayer>(
        "board_join_room",
        { p_room_id: roomId, p_name: name },
        { "23505": "Ce nom est déjà pris dans cette partie." },
    );

export const chooseTeam = (room: BoardRoom, team: number) =>
    rpc("board_choose_team", { p_room_id: room.id, p_team: team });

export type BoardSettingsChange = Partial<
    Pick<
        BoardRoom,
        "solo" | "gifts" | "excluded_kinds" | "rounds" | "timer_seconds"
    >
>;

export const setBoardSettings = (
    room: BoardRoom,
    change: BoardSettingsChange,
) => update(room, "lobby", change);

export const startBoardGame = (room: BoardRoom) =>
    rpc("board_start_game", { p_room_id: room.id, p_rounds: room.rounds });

export const rollDie = (room: BoardRoom) =>
    rpc("board_roll", { p_room_id: room.id, p_expected_turn: room.turn });

const startQuestion = (room: BoardRoom, kind: QuestionKind) =>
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

const startChallenge = (room: BoardRoom, kind: ChallengeKind) =>
    rpc("board_start_mime", {
        p_room_id: room.id,
        p_expected_round: room.round,
        p_question_id: nextChallenge(room, kind)?.id,
        p_seconds: CHALLENGE_SECONDS[kind],
    });

export const submitBoardAnswer = (
    room: BoardRoom,
    player: BoardPlayer,
    answer: { choice: number } | { most: string; least: string },
) =>
    execute(
        getSupabase()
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
            }),
        {
            "23505": isPerPlayer(room)
                ? "Vous avez déjà voté."
                : "Votre équipe a déjà répondu.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        },
    );

// Esprit commun answers go through the host's review first, as in the card game.
export const closeBoardAnswers = (room: BoardRoom) =>
    update(room, "answering", {
        status: activeSpace(room) === "common" ? "grouping" : "reveal",
    });

export const updateBoardReview = (room: BoardRoom, review: Partial<Review>) =>
    update(room, "grouping", review);

export const showBoardScores = (room: BoardRoom) =>
    update(room, "grouping", { status: "reveal" });

const drawFateCard = (room: BoardRoom) =>
    rpc("board_draw_fate", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_card: nextFateCard(room).id,
    });

// Plays the card of the space the team landed on.
export function drawCard(room: BoardRoom, kind: CardKind) {
    if (kind === "fate") return drawFateCard(room);
    return kind === "quiz" || kind === "common" || kind === "who"
        ? startQuestion(room, kind)
        : startChallenge(room, kind);
}

export async function setGifts(room: BoardRoom, change: GiftChange) {
    if (!change.players.length) return;
    await rpc("board_set_gifts", {
        p_room_id: room.id,
        p_players: change.players,
        p_gifts: change.gifts,
    });
}

export const freezeGift = (player: BoardPlayer, frozenUntil: number) =>
    execute(
        getSupabase()
            .from("board_players")
            .update({ frozen_until: frozenUntil })
            .eq("id", player.id),
    );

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

export const transferBoardHost = (room: BoardRoom, playerId: string) =>
    execute(
        getSupabase()
            .from("board_rooms")
            .update({ host_player_id: playerId })
            .eq("id", room.id),
    );

// Back to the lobby with the same players and teams; gifts stay where they are.
// Without the board, deck: the new cards, drawn as in the card games.
export async function restartBoardGame(room: BoardRoom, deck?: string[]) {
    await rpc("board_restart_game", { p_room_id: room.id });
    if (deck)
        await execute(
            getSupabase()
                .from("board_rooms")
                .update({ deck })
                .eq("id", room.id)
                .eq("status", "lobby"),
        );
}

export async function endBoardGame(room: BoardRoom) {
    await update(room, room.status, { status: "ended" });
}
