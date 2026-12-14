export type RoomStatus =
    "lobby" | "answering" | "grouping" | "reveal" | "ended";

export type Merges = Record<string, string>;

export type Room = {
    id: string;
    code: string;
    status: RoomStatus;
    deck: string[];
    round: number;
    timer_seconds: number;
    round_ends_at: string | null;
    merges: Merges;
    // Group keys refused by the host for the current round.
    rejected: string[];
    scored_round: number;
    host_player_id: string | null;
};

export type Player = {
    id: string;
    room_id: string;
    name: string;
    score: number;
    created_at: string;
};

export type Answer = {
    id: string;
    room_id: string;
    round: number;
    player_id: string;
    most: string;
    least: string;
};
