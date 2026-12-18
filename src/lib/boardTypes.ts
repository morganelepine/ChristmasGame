import type { Merges } from "./types";

export type BoardStatus =
    | "lobby"
    | "rolling"
    | "landed"
    | "answering"
    | "grouping"
    | "reveal"
    | "fate"
    | "mime"
    | "ended";

export type BoardRoom = {
    id: string;
    code: string;
    status: BoardStatus;
    board_size: number;
    // Everyone plays alone: each player becomes a team when the game starts.
    solo: boolean;
    // Real gifts are swapped by some Coup du sort cards; without them, those cards are left out.
    gifts: boolean;
    rounds: number;
    // Distance covered by each team (index = team - 1), laps included.
    positions: number[];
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
    // Last turn during which this gift cannot move.
    frozen_until: number;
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
    created_at: string;
};
