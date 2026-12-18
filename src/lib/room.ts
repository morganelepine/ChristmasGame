import { CARDS, currentCardType } from "@/data/cards";
import { execute, rpc } from "./db";
import { computeRound, type Review } from "./scoring";
import { ensureUserId, getSupabase } from "./supabase";
import type { Answer, Player, Room, RoomStatus } from "./types";

const CODE_LENGTH = 4;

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

const rooms = () => getSupabase().from("rooms");

export async function createRoom(): Promise<Room> {
    await ensureUserId();
    return rpc<Room>("create_room", { p_deck: drawDeck(CARDS.length) });
}

export const joinRoom = (roomId: string, name: string) =>
    rpc<Player>(
        "join_room",
        { p_room_id: roomId, p_name: name },
        { "23505": "Ce nom est déjà pris dans cette partie." },
    );

// Ask to play as an existing player from this device; the host or the TV must accept.
export const requestClaim = (playerId: string) =>
    rpc("request_claim", { p_player_id: playerId });

export const answerClaim = (playerId: string, accept: boolean) =>
    rpc("answer_claim", { p_player_id: playerId, p_accept: accept });

export const setTimer = (room: Room, seconds: number) =>
    execute(rooms().update({ timer_seconds: seconds }).eq("id", room.id));

// The chosen cards, played in random order.
export const setDeck = (room: Room, cardIds: string[]) =>
    execute(
        rooms()
            .update({ deck: shuffle(cardIds) })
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

    const { points } = computeRound(answers, room, currentCardType(room));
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

// Points of the round being revealed, as long as they are not yet added to the scores.
export function pendingPoints(
    room: Room,
    answers: Answer[],
): Record<string, number> {
    if (room.status !== "reveal" || room.scored_round >= room.round) return {};
    return computeRound(answers, room, currentCardType(room)).points;
}

export const restartGame = (room: Room, playedIds: ReadonlySet<string>) =>
    rpc("restart_game", {
        p_room_id: room.id,
        p_deck: drawDeck(room.deck.length, playedIds),
    });

export const transferHost = (room: Room, playerId: string) =>
    execute(rooms().update({ host_player_id: playerId }).eq("id", room.id));
