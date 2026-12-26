import {
    BOARD,
    IMPOSTOR_MIN_PLAYERS,
    IMPOSTOR_SECONDS,
    LIST_SECONDS,
    MIME_SECONDS,
    dieKinds,
    type GameKind,
} from "@/data/board";
import type { Review } from "./scoring";
import {
    activeSpace,
    addMoves,
    boardDeck,
    faceOf,
    impostorOf,
    isUnmasked,
    nextFate,
    votedCard,
    nextChallenge,
    nextGame,
    nextStreaks,
    type ChallengeKind,
    nextQuestionId,
    type GiftChange,
    type QuestionKind,
} from "./boardRules";
import type {
    BoardAnswer,
    BoardPlayer,
    BoardRoom,
    BoardStatus,
} from "./boardTypes";
import { execute, GameError, rpc } from "./db";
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

// Too few people for Imposteur: the game cannot start, and the board leaves its spaces out.
// played: cards already played on the host's phone, put last in the board's deck.
export async function startBoardGame(
    room: BoardRoom,
    playerCount: number,
    played: ReadonlySet<string>,
) {
    let excluded = room.excluded_kinds;
    if (playerCount < IMPOSTOR_MIN_PLAYERS) {
        const message = `Imposteur se joue à ${IMPOSTOR_MIN_PLAYERS} ou plus.`;
        if (room.game === "impostor") throw new GameError(message);
        if (room.game === "board" && !excluded.includes("impostor")) {
            excluded = [...excluded, "impostor"];
            if (!dieKinds(excluded).length)
                throw new GameError(`${message} Cochez un autre jeu.`);
        }
    }
    if (room.game === "board")
        await update(room, "lobby", {
            excluded_kinds: excluded,
            deck: boardDeck(excluded, played),
        });
    await rpc("board_start_game", {
        p_room_id: room.id,
        p_rounds: room.rounds,
    });
}

export const rollDie = (room: BoardRoom) =>
    rpc("board_roll", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_die: faceOf(nextGame(room), room.excluded_kinds),
    });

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

// Mime, Cite 5 and Imposteur: a timer, then the host gives the result.
export const showChallengeResult = (room: BoardRoom, result: number) =>
    update(room, "challenge", { status: "reveal", challenge_result: result });

// Imposteur: the votes decide.
export function revealImpostor(
    room: BoardRoom,
    players: BoardPlayer[],
    answers: BoardAnswer[],
) {
    const impostor = impostorOf(room, players);
    return showChallengeResult(
        room,
        impostor && isUnmasked(answers, impostor.id) ? 1 : 0,
    );
}

const startChallenge = (room: BoardRoom, kind: ChallengeKind) =>
    rpc("board_start_challenge", {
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
                ...("choice" in answer
                    ? { choice: answer.choice }
                    : { most: answer.most.trim(), least: answer.least.trim() }),
            }),
        {
            "23505": "Votre équipe a déjà répondu.",
            "42501": "Temps écoulé : la réponse n'a pas été enregistrée.",
        },
    );

export const voteImpostor = (
    room: BoardRoom,
    player: BoardPlayer,
    suspect: string,
) =>
    execute(
        getSupabase().from("board_answers").insert({
            room_id: room.id,
            round: room.round,
            team: player.team,
            player_id: player.id,
            per_player: true,
            suspect,
        }),
        { "23505": "Vous avez déjà voté." },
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

// Plays the card of the game the die picked.
export const drawCard = (room: BoardRoom, kind: GameKind) =>
    kind === "quiz" || kind === "common" || kind === "who"
        ? startQuestion(room, kind)
        : startChallenge(room, kind);

// The pawns move by the cases won, then a vote or a Coup du sort may come before the turn ends.
export function advancePawns(
    room: BoardRoom,
    moves: number[],
    playerCount: number,
) {
    const positions = addMoves(room.positions, moves);
    const streaks = nextStreaks(room, moves);
    const fate = nextFate(room, moves, playerCount);
    if (!fate) return nextTurn(room, positions, streaks);
    if (fate === "vote")
        return rpc("board_start_vote", {
            p_room_id: room.id,
            p_expected_turn: room.turn,
            p_positions: positions,
            p_streaks: streaks,
        });
    return playFate(room, fate.id, positions, streaks);
}

const playFate = (
    room: BoardRoom,
    cardId: string,
    positions: number[] | null = null,
    streaks: number[] | null = null,
) =>
    rpc("board_land_on_fate", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_positions: positions,
        p_card: cardId,
        p_streaks: streaks,
    });

export const voteForCard = (room: BoardRoom, choice: number) =>
    rpc("board_vote_card", { p_room_id: room.id, p_choice: choice });

export async function closeCardVote(room: BoardRoom, players: BoardPlayer[]) {
    const card = votedCard(room, players);
    if (card) await playFate(room, card.id);
}

// Moves the gifts, or none, and ends the team's streak in the same server call. The result
// stays on the screens until nextTurn.
export const spendStreak = (
    room: BoardRoom,
    team: number,
    change: GiftChange,
) =>
    rpc("board_use_streak", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_team: team,
        p_players: change.players,
        p_gifts: change.gifts,
    });

// Applies the card once; the result stays on the screens until nextTurn.
export async function setGifts(room: BoardRoom, change: GiftChange) {
    if (!change.players.length) return;
    await rpc("board_set_gifts", {
        p_room_id: room.id,
        p_players: change.players,
        p_gifts: change.gifts,
    });
}

// "Rennes en forme": the team rolls again and plays another game, from its own phone or the host's.
export const rollAgain = (room: BoardRoom) =>
    rpc("board_roll_again", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_die: faceOf(nextGame(room), room.excluded_kinds),
    });

// Cases won during this turn are added in the same server call that ends it.
// The server holds the turn while a team has a streak to spend.
export const nextTurn = (
    room: BoardRoom,
    positions: number[] | null = null,
    streaks: number[] | null = null,
) =>
    rpc("board_next_turn", {
        p_room_id: room.id,
        p_expected_turn: room.turn,
        p_positions: positions,
        p_streaks: streaks,
    });

export const transferBoardHost = (room: BoardRoom, playerId: string) =>
    execute(
        getSupabase()
            .from("board_rooms")
            .update({ host_player_id: playerId })
            .eq("id", room.id),
    );

// Without the board there is no TV to hand the role over: any player can take it.
export const takeBoardHost = (room: BoardRoom) =>
    rpc("board_take_host", { p_room_id: room.id });

// Back to the lobby with the same players and teams; gifts stay where they are.
// Without the board, deck: the new cards, drawn as in the card games.
export const restartBoardGame = (room: BoardRoom, deck?: string[]) =>
    rpc("board_restart_game", { p_room_id: room.id, p_deck: deck ?? null });

export async function endBoardGame(room: BoardRoom) {
    await update(room, room.status, { status: "ended" });
}
