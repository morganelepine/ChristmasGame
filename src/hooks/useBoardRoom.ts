"use client";

import { useEffect, useState } from "react";
import { ensureUserId, getSupabase } from "@/lib/supabase";
import type { BoardAnswer, BoardPlayer, BoardRoom } from "@/lib/boardTypes";

const SUBSCRIPTION_WARMUP_MS = 2000;

export type BoardRoomState =
    | { status: "loading" }
    | { status: "notfound" }
    | { status: "error"; message: string }
    | {
          status: "ready";
          userId: string;
          room: BoardRoom;
          players: BoardPlayer[];
          answers: BoardAnswer[];
      };

// Same approach as useRoom (whole state refetched on every change), on the board_* tables.
export function useBoardRoom(code: string): BoardRoomState {
    const [state, setState] = useState<BoardRoomState>({ status: "loading" });

    useEffect(() => {
        const supabase = getSupabase();
        let cancelled = false;
        let latestRequest = 0;
        let channel: ReturnType<typeof supabase.channel> | null = null;
        let warmupTimer: ReturnType<typeof setTimeout> | undefined;
        let userId: string | null = null;

        async function refresh(): Promise<BoardRoom | null> {
            const request = ++latestRequest;
            const stale = () => cancelled || request !== latestRequest;
            const roomResult = await supabase
                .from("board_rooms")
                .select("*")
                .eq("code", code)
                .maybeSingle();
            if (stale()) return null;
            if (roomResult.error || !roomResult.data) {
                setState(
                    roomResult.error
                        ? { status: "error", message: roomResult.error.message }
                        : { status: "notfound" },
                );
                return null;
            }
            const room = roomResult.data as BoardRoom;
            const [playersResult, answersResult] = await Promise.all([
                supabase
                    .from("board_players")
                    .select("*")
                    .eq("room_id", room.id)
                    .order("created_at"),
                supabase
                    .from("board_answers")
                    .select("*")
                    .eq("room_id", room.id)
                    .eq("round", room.round),
            ]);
            if (stale()) return room;
            const error = playersResult.error ?? answersResult.error;
            setState(
                error
                    ? { status: "error", message: error.message }
                    : {
                          status: "ready",
                          userId: userId!,
                          room,
                          players: playersResult.data as BoardPlayer[],
                          answers: answersResult.data as BoardAnswer[],
                      },
            );
            return room;
        }

        const onChange = () => void refresh();
        const onVisible = () => {
            if (document.visibilityState === "visible" && userId) onChange();
        };

        async function start() {
            userId = await ensureUserId();
            const { data, error } = await supabase.rpc("board_enter_room", {
                p_code: code,
            });
            if (error) throw error;
            if (cancelled) return;
            if (!data) {
                setState({ status: "notfound" });
                return;
            }
            const room = await refresh();
            if (!room || cancelled) return;
            const listen = (table: string, column: string) => ({
                event: "*" as const,
                schema: "public",
                table,
                filter: `${column}=eq.${room.id}`,
            });
            channel = supabase
                .channel(`board:${room.id}`)
                .on("postgres_changes", listen("board_rooms", "id"), onChange)
                .on(
                    "postgres_changes",
                    listen("board_players", "room_id"),
                    onChange,
                )
                .on(
                    "postgres_changes",
                    listen("board_answers", "room_id"),
                    onChange,
                )
                .subscribe((status) => {
                    if (status !== "SUBSCRIBED") return;
                    onChange();
                    warmupTimer = setTimeout(onChange, SUBSCRIPTION_WARMUP_MS);
                });
        }
        start().catch((error: { message?: string }) => {
            if (cancelled) return;
            setState({
                status: "error",
                message: error.message ?? "Réessayez dans un instant.",
            });
        });
        document.addEventListener("visibilitychange", onVisible);

        return () => {
            cancelled = true;
            clearTimeout(warmupTimer);
            document.removeEventListener("visibilitychange", onVisible);
            if (channel) void supabase.removeChannel(channel);
        };
    }, [code]);

    return state;
}
