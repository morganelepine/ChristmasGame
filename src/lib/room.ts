import { CARDS, currentCardType } from "@/data/cards";
import { computeRound, type Review } from "./scoring";
import { ensureUserId, getSupabase } from "./supabase";
import type { Answer, Player, Room, RoomStatus } from "./types";

const CODE_LENGTH = 4;

export class GameError extends Error {}

type DbError = { code?: string; message: string };

// Raised by our SQL functions with a message written for the players.
const USER_MESSAGE_CODE = "GA001";

function fail(error: DbError, messages: Record<string, string> = {}): never {
    if (error.code === USER_MESSAGE_CODE) throw new GameError(error.message);
    throw new GameError(
        messages[error.code ?? ""] ?? `Erreur : ${error.message}`,
    );
}

function shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export function normalizeRoomCode(code: string): string {
    return code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, CODE_LENGTH);
}

export const ROOM_CODE_LENGTH = CODE_LENGTH;

// Random deck that uses cards not played yet first, then the others.
export function drawDeck(
    size: number,
    playedIds: ReadonlySet<string> = new Set(),
): string[] {
    const ids = CARDS.map((card) => card.id);
    const fresh = shuffle(ids.filter((id) => !playedIds.has(id)));
    const played = shuffle(ids.filter((id) => playedIds.has(id)));
    return [...fresh, ...played].slice(0, size);
}

export async function createRoom(): Promise<Room> {
    await ensureUserId();
    const { data, error } = await getSupabase().rpc("create_room", {
        p_deck: drawDeck(CARDS.length),
    });
    if (error) fail(error);
    return data as Room;
}

export async function joinRoom(roomId: string, name: string): Promise<Player> {
    const { data, error } = await getSupabase().rpc("join_room", {
        p_room_id: roomId,
        p_name: name,
    });
    if (error)
        fail(error, { "23505": "Ce nom est déjà pris dans cette partie." });
    return data as Player;
}

// Ask to play as an existing player from this device; the host or the TV must accept.
export async function requestClaim(playerId: string) {
    const { error } = await getSupabase().rpc("request_claim", {
        p_player_id: playerId,
    });
    if (error) fail(error);
}

export async function answerClaim(playerId: string, accept: boolean) {
    const { error } = await getSupabase().rpc("answer_claim", {
        p_player_id: playerId,
        p_accept: accept,
    });
    if (error) fail(error);
}

export async function setTimer(room: Room, seconds: number) {
    const { error } = await getSupabase()
        .from("rooms")
        .update({ timer_seconds: seconds })
        .eq("id", room.id);
    if (error) fail(error);
}

// The chosen cards, played in random order.
export async function setDeck(room: Room, cardIds: string[]) {
    const { error } = await getSupabase()
        .from("rooms")
        .update({ deck: shuffle(cardIds) })
        .eq("id", room.id)
        .eq("status", "lobby");
    if (error) fail(error);
}

export async function startNextRound(room: Room) {
    const { error } = await getSupabase().rpc("start_round", {
        p_room_id: room.id,
        p_expected_round: room.round,
    });
    if (error) fail(error);
}

async function moveTo(room: Room, from: RoomStatus, to: RoomStatus) {
    const { error } = await getSupabase()
        .from("rooms")
        .update({ status: to })
        .eq("id", room.id)
        .eq("status", from)
        .eq("round", room.round);
    if (error) fail(error);
}

// Answers are shown without points first, so the host can merge identical ones.
// "Qui de nous ?" answers are picked from the players' names: nothing to merge.
export const closeAnswers = (room: Room) =>
    moveTo(
        room,
        "answering",
        currentCardType(room) === "who" ? "reveal" : "grouping",
    );

export const showScores = (room: Room) => moveTo(room, "grouping", "reveal");

export async function updateReview(room: Room, review: Partial<Review>) {
    const { error } = await getSupabase()
        .from("rooms")
        .update(review)
        .eq("id", room.id);
    if (error) fail(error);
}

export async function submitAnswer(
    room: Room,
    playerId: string,
    most: string,
    least: string,
) {
    const { error } = await getSupabase().from("answers").insert({
        room_id: room.id,
        round: room.round,
        player_id: playerId,
        most: most.trim(),
        least: least.trim(),
    });
    if (error) {
        fail(error, {
            "23505": "Vous avez déjà répondu à cette carte.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        });
    }
}

// scored_round acts as a lock so points are never added twice for the same round.
async function applyScores(room: Room, players: Player[], answers: Answer[]) {
    const supabase = getSupabase();
    const { data, error } = await supabase
        .from("rooms")
        .update({ scored_round: room.round })
        .eq("id", room.id)
        .lt("scored_round", room.round)
        .select("id");
    if (error) fail(error);
    if (!data?.length) return;

    const { points } = computeRound(answers, room, currentCardType(room));
    const updates = players
        .filter((player) => points[player.id])
        .map((player) =>
            supabase
                .from("players")
                .update({ score: player.score + points[player.id] })
                .eq("id", player.id),
        );
    for (const { error: updateError } of await Promise.all(updates)) {
        if (updateError) fail(updateError);
    }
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
    const { error } = await getSupabase()
        .from("rooms")
        .update({ status: "ended" })
        .eq("id", room.id);
    if (error) fail(error);
}

// Points of the round being revealed, as long as they are not yet added to the scores.
export function pendingPoints(
    room: Room,
    answers: Answer[],
): Record<string, number> {
    if (room.status !== "reveal" || room.scored_round >= room.round) return {};
    return computeRound(answers, room, currentCardType(room)).points;
}

export async function restartGame(room: Room, playedIds: ReadonlySet<string>) {
    const deck = drawDeck(room.deck.length, playedIds);
    const { error } = await getSupabase().rpc("restart_game", {
        p_room_id: room.id,
        p_deck: deck,
    });
    if (error) fail(error);
}

export async function transferHost(room: Room, playerId: string) {
    const { error } = await getSupabase()
        .from("rooms")
        .update({ host_player_id: playerId })
        .eq("id", room.id);
    if (error) fail(error);
}
