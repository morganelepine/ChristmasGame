import type { CardKind } from "@/data/board";
import type { Merges } from "./types";

// Games played alone, without the board.
export type SingleBoardGame = "quiz" | "mime" | "list" | "impostor";

export type BoardStatus =
    | "lobby"
    | "rolling"
    | "landed"
    | "answering"
    | "grouping"
    | "reveal"
    | "fate"
    // Everyone picks the next Coup du sort between two cards.
    | "vote"
    // A team that won several games in a row moves the gifts before the turn ends.
    | "streak"
    | "challenge"
    | "ended";

export type BoardRoom = {
    id: string;
    code: string;
    status: BoardStatus;
    // "board", or a single game played without the board: no die, no Coup du sort,
    // everyone alone, positions hold the points, and the game ends after the deck.
    game: "board" | SingleBoardGame;
    // Cards of a single game, in play order (empty on the board).
    deck: string[];
    board_size: number;
    // Everyone plays alone: each player becomes a team when the game starts.
    solo: boolean;
    // Real gifts, moved by the Coup du sort cards; without them, the cards move the pawns.
    gifts: boolean;
    // Kinds of cards left out of the board by the host.
    excluded_kinds: CardKind[];
    rounds: number;
    // Distance covered by each team (index = team - 1), laps included.
    positions: number[];
    // Games won in a row by each team (index = team - 1), counted with real gifts only.
    streaks: number[];
    // Rolls since the last Coup du sort.
    sack: number;
    // Ids of the people whose gifts a card has just moved: every screen shows it until the
    // turn goes on. Two people: the first one swapped with the second.
    gift_moves: string[];
    turn: number;
    active_team: number | null;
    die: number | null;
    question_id: string | null;
    fate_card: string | null;
    // Mime: team that found it (0: nobody). Cite 5: right answers.
    challenge_result: number | null;
    round: number;
    timer_seconds: number;
    round_ends_at: string | null;
    merges: Merges;
    rejected: string[];
    host_player_id: string | null;
    tv_user_id: string | null;
};

export type BoardPlayer = {
    id: string;
    room_id: string;
    name: string;
    user_id: string | null;
    team: number | null;
    gift: number;
    // Card picked in the vote under way (0 or 1).
    vote: number | null;
    created_at: string;
};

export type BoardAnswer = {
    id: string;
    room_id: string;
    round: number;
    team: number;
    player_id: string;
    choice: number | null;
    most: string;
    least: string;
    // Imposteur: the player this one voted for.
    suspect: string | null;
    created_at: string;
};
