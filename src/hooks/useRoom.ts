"use client";

import type { Answer, Player, Room } from "@/lib/types";
import {
    useRealtimeRoom,
    type RealtimeRoomState,
    type RoomSource,
} from "./useRealtimeRoom";

export type RoomState = RealtimeRoomState<Room, Player, Answer>;

const CARD_GAME: RoomSource = {
    enterRpc: "enter_room",
    rooms: "rooms",
    players: "players",
    answers: "answers",
};

export const useRoom = (code: string): RoomState =>
    useRealtimeRoom(code, CARD_GAME);
