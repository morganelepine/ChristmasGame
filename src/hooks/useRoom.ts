"use client";

import { useEffect, useState } from "react";
import { ensureUserId, getSupabase } from "@/lib/supabase";
import type { Answer, Player, Room } from "@/lib/types";

const SUBSCRIPTION_WARMUP_MS = 2000;

export type RoomState =
    | { status: "loading" }
    | { status: "notfound" }
    | { status: "error"; message: string }
    | {
          status: "ready";
          userId: string;
          room: Room;
          players: Player[];
          answers: Answer[];
      };

// Refetches the whole (small) room state on every change: simpler than patching
// rows and self-healing after a phone wakes up from sleep.
export function useRoom(code: string): RoomState {
    const [state, setState] = useState<RoomState>({ status: "loading" });

    useEffect(() => {
        const supabase = getSupabase();
        let cancelled = false;
        let latestRequest = 0;
        let channel: ReturnType<typeof supabase.channel> | null = null;
        let warmupTimer: ReturnType<typeof setTimeout> | undefined;

        // Rooms are only readable once the server has seen their code.
        async function enter(): Promise<string | null> {
            const id = await ensureUserId();
            const { data, error } = await supabase.rpc("enter_room", {
                p_code: code,
            });
            if (error) throw error;
            if (!data && !cancelled) setState({ status: "notfound" });
            return data ? id : null;
        }

        async function refresh(userId: string): Promise<Room | null> {
            const request = ++latestRequest;
            const roomResult = await supabase
                .from("rooms")
                .select("*")
                .eq("code", code)
                .maybeSingle();
            if (cancelled || request !== latestRequest) return null;
            if (roomResult.error) {
                setState({
                    status: "error",
                    message: roomResult.error.message,
                });
                return null;
            }
            if (!roomResult.data) {
                setState({ status: "notfound" });
                return null;
            }
            const room = roomResult.data as Room;
            const [playersResult, answersResult] = await Promise.all([
                supabase
                    .from("players")
                    .select("*")
                    .eq("room_id", room.id)
                    .order("created_at"),
                supabase
                    .from("answers")
                    .select("*")
                    .eq("room_id", room.id)
                    .eq("round", room.round),
            ]);
            if (cancelled || request !== latestRequest) return room;
            const error = playersResult.error ?? answersResult.error;
            if (error) {
                setState({ status: "error", message: error.message });
                return room;
            }
            setState({
                status: "ready",
                userId,
                room,
                players: playersResult.data as Player[],
                answers: answersResult.data as Answer[],
            });
            return room;
        }

        let userId: string | null = null;
        const onChange = () => {
            if (userId) void refresh(userId);
        };
        const onVisible = () => {
            if (document.visibilityState === "visible") onChange();
        };

        async function start() {
            userId = await enter();
            if (!userId || cancelled) return;
            const room = await refresh(userId);
            if (!room || cancelled) return;
            const filter = (column: string) => `${column}=eq.${room.id}`;
            channel = supabase
                .channel(`room:${room.id}`)
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "rooms",
                        filter: filter("id"),
                    },
                    onChange,
                )
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "players",
                        filter: filter("room_id"),
                    },
                    onChange,
                )
                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "answers",
                        filter: filter("room_id"),
                    },
                    onChange,
                )
                // Catches changes made between the first fetch and the subscription. Supabase may
                // drop events for a short while after SUBSCRIBED, hence the delayed second refresh.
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
