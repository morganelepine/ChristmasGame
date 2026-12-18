"use client";

import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";
import {
    useRealtimeRoom,
    type RealtimeRoomState,
    type RoomSource,
} from "./useRealtimeRoom";

export type BoardRoomState = RealtimeRoomState<
    BoardRoom,
    BoardPlayer,
    BoardAnswer
>;

const BOARD_GAME: RoomSource = {
    enterRpc: "board_enter_room",
    rooms: "board_rooms",
    players: "board_players",
    answers: "board_answers",
};

export const useBoardRoom = (code: string): BoardRoomState =>
    useRealtimeRoom(code, BOARD_GAME);
