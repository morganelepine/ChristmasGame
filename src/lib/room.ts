import { cardsOf, currentCardType, type CardType } from "@/data/cards";
import { execute, rpc } from "./db";
import { drawDeck } from "./random";
import { computeRound, type Review, type RoundResult } from "./scoring";
import { ensureUserId, getSupabase } from "./supabase";
import type { Answer, Player, Room, RoomStatus } from "./types";

export const ROOM_CODE_LENGTH = 4;

export function normalizeRoomCode(code: string): string {
    return code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, ROOM_CODE_LENGTH);
}

// Random deck of a game's cards, cards not played yet first.
export const drawCardDeck = (
    game: CardType,
    size: number,
    playedIds?: ReadonlySet<string>,
) =>
    drawDeck(
        cardsOf(game).map((card) => card.id),
        size,
        playedIds,
    );

const rooms = () => getSupabase().from("rooms");

export async function createRoom(game: CardType): Promise<Room> {
    await ensureUserId();
    return rpc<Room>("create_room", {
        p_game: game,
        p_deck: drawCardDeck(game, cardsOf(game).length),
    });
}

export const joinRoom = (roomId: string, name: string) =>
    rpc<Player>(
        "join_room",
        { p_room_id: roomId, p_name: name },
        { "23505": "Ce nom est déjà pris dans cette partie." },
    );

// Ask to play as an existing player from this device; the host must accept.
export const requestClaim = (playerId: string) =>
    rpc("request_claim", { p_player_id: playerId });

export const answerClaim = (playerId: string, accept: boolean) =>
    rpc("answer_claim", { p_player_id: playerId, p_accept: accept });

export const setTimer = (room: Room, seconds: number) =>
    execute(rooms().update({ timer_seconds: seconds }).eq("id", room.id));

// Drawn in play order: cards never played on this phone first.
export const setDeck = (
    room: Room,
    count: number,
    playedIds: ReadonlySet<string>,
) =>
    execute(
        rooms()
            .update({ deck: drawCardDeck(room.game, count, playedIds) })
            .eq("id", room.id)
            .eq("status", "lobby"),
    );

export const startNextRound = (room: Room) =>
    rpc("start_round", {
        p_room_id: room.id,
        p_expected_round: room.round,
    });

const moveTo = (room: Room, from: RoomStatus, to: RoomStatus) =>
    execute(
        rooms()
            .update({ status: to })
            .eq("id", room.id)
            .eq("status", from)
            .eq("round", room.round),
    );

// Answers are shown without points first, so the host can merge identical ones.
// "Qui de nous ?" answers are picked from the players' names: nothing to merge.
export const closeAnswers = (room: Room) =>
    moveTo(
        room,
        "answering",
        currentCardType(room) === "who" ? "reveal" : "grouping",
    );

export const showScores = (room: Room) => moveTo(room, "grouping", "reveal");

export const updateReview = (room: Room, review: Partial<Review>) =>
    execute(rooms().update(review).eq("id", room.id));

export const submitAnswer = (
    room: Room,
    playerId: string,
    most: string,
    least: string,
) =>
    execute(
        getSupabase().from("answers").insert({
            room_id: room.id,
            round: room.round,
            player_id: playerId,
            most: most.trim(),
            least: least.trim(),
        }),
        {
            "23505": "Vous avez déjà répondu à cette carte.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        },
    );

// Points of the current card, scored by its type.
export const roundResult = (room: Room, answers: Answer[]) =>
    computeRound(answers, room, currentCardType(room));

// scored_round acts as a lock so points are never added twice for the same round.
async function applyScores(room: Room, players: Player[], answers: Answer[]) {
    const locked = await execute(
        rooms()
            .update({ scored_round: room.round })
            .eq("id", room.id)
            .lt("scored_round", room.round)
            .select("id"),
    );
    if (!locked?.length) return;

    const { points } = roundResult(room, answers);
    await Promise.all(
        players
            .filter((player) => points[player.id])
            .map((player) =>
                execute(
                    getSupabase()
                        .from("players")
                        .update({ score: player.score + points[player.id] })
                        .eq("id", player.id),
                ),
            ),
    );
}

export const hasNextCard = (room: Room) => room.round < room.deck.length;

export async function goToNextCard(
    room: Room,
    players: Player[],
    answers: Answer[],
) {
    await applyScores(room, players, answers);
    if (hasNextCard(room)) await startNextRound(room);
    else await endGame(room, players, answers);
}

export async function endGame(
    room: Room,
    players: Player[],
    answers: Answer[],
) {
    if (room.status === "grouping" || room.status === "reveal")
        await applyScores(room, players, answers);
    await execute(rooms().update({ status: "ended" }).eq("id", room.id));
}

// Points of the round being revealed (result: its roundResult()), as long as they are
// not yet added to the scores.
export const pendingPoints = (
    room: Room,
    result: RoundResult | null,
): Record<string, number> =>
    result && room.status === "reveal" && room.scored_round < room.round
        ? result.points
        : {};

export const restartGame = (room: Room, playedIds: ReadonlySet<string>) =>
    rpc("restart_game", {
        p_room_id: room.id,
        p_deck: drawCardDeck(room.game, room.deck.length, playedIds),
    });

export const transferHost = (room: Room, playerId: string) =>
    execute(rooms().update({ host_player_id: playerId }).eq("id", room.id));

// No shared screen to hand the role over: any player can take it from an absent host.
export const takeHost = (room: Room) =>
    rpc("take_host", { p_room_id: room.id });
