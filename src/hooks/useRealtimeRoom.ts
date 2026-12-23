"use client";

import { useEffect, useState } from "react";
import { ensureUserId, getSupabase } from "@/lib/supabase";

const SUBSCRIPTION_WARMUP_MS = 2000;
// One action (scoring a round, starting a card) fires an event per written row:
// waiting this long turns a burst into a single refetch per device.
const COALESCE_MS = 100;

export type RealtimeRoomState<Room, Player, Answer> =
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

// Every state but "ready", whatever the game.
export type RoomLoadState = Exclude<
    RealtimeRoomState<unknown, unknown, unknown>,
    { status: "ready" }
>;

// The player this device plays as, once it has joined.
export const myPlayer = <Player extends { user_id: string | null }>(
    state: RealtimeRoomState<unknown, Player, unknown>,
): Player | undefined =>
    state.status === "ready"
        ? state.players.find((player) => player.user_id === state.userId)
        : undefined;

// One game's tables, and the function that lets this device read a room from its code.
export type RoomSource = {
    enterRpc: string;
    rooms: string;
    players: string;
    answers: string;
};

type RoomRow = { id: string; round: number };

// Refetches the whole (small) room state on every change: simpler than patching
// rows and self-healing after a phone wakes up from sleep.
export function useRealtimeRoom<Room extends RoomRow, Player, Answer>(
    code: string,
    source: RoomSource,
): RealtimeRoomState<Room, Player, Answer> {
    const [state, setState] = useState<RealtimeRoomState<Room, Player, Answer>>(
        { status: "loading" },
    );

    useEffect(() => {
        const supabase = getSupabase();
        let cancelled = false;
        let refreshing = false;
        let dirty = false;
        let coalesceTimer: ReturnType<typeof setTimeout> | undefined;
        let channel: ReturnType<typeof supabase.channel> | null = null;
        let warmupTimer: ReturnType<typeof setTimeout> | undefined;
        let userId: string | null = null;

        // Rooms are only readable once the server has seen their code.
        async function enter(): Promise<boolean> {
            const id = await ensureUserId();
            const { data, error } = await supabase.rpc(source.enterRpc, {
                p_code: code,
            });
            if (error) throw error;
            if (!data) {
                if (!cancelled) setState({ status: "notfound" });
                return false;
            }
            userId = id;
            return true;
        }

        async function refresh(id: string): Promise<Room | null> {
            const roomResult = await supabase
                .from(source.rooms)
                .select("*")
                .eq("code", code)
                .maybeSingle();
            if (cancelled) return null;
            if (roomResult.error || !roomResult.data) {
                setState(
                    roomResult.error
                        ? { status: "error", message: roomResult.error.message }
                        : { status: "notfound" },
                );
                return null;
            }
            const room = roomResult.data as Room;
            const [playersResult, answersResult] = await Promise.all([
                supabase
                    .from(source.players)
                    .select("*")
                    .eq("room_id", room.id)
                    .order("created_at"),
                supabase
                    .from(source.answers)
                    .select("*")
                    .eq("room_id", room.id)
                    .eq("round", room.round),
            ]);
            if (cancelled) return room;
            const error = playersResult.error ?? answersResult.error;
            setState(
                error
                    ? { status: "error", message: error.message }
                    : {
                          status: "ready",
                          userId: id,
                          room,
                          players: playersResult.data as Player[],
                          answers: answersResult.data as Answer[],
                      },
            );
            return room;
        }

        // Refreshes run one at a time; changes seen meanwhile trigger one more afterwards.
        async function refreshNow() {
            coalesceTimer = undefined;
            if (!userId) return;
            if (refreshing) {
                dirty = true;
                return;
            }
            refreshing = true;
            try {
                do {
                    dirty = false;
                    await refresh(userId);
                } while (dirty && !cancelled);
            } finally {
                refreshing = false;
            }
        }
        const onChange = () => {
            coalesceTimer ??= setTimeout(refreshNow, COALESCE_MS);
        };
        const onVisible = () => {
            if (document.visibilityState === "visible") onChange();
        };

        async function start() {
            if (!(await enter()) || cancelled || !userId) return;
            const room = await refresh(userId);
            if (!room || cancelled) return;
            const listen = (table: string, column: string) => ({
                event: "*" as const,
                schema: "public",
                table,
                filter: `${column}=eq.${room.id}`,
            });
            channel = supabase
                .channel(`${source.rooms}:${room.id}`)
                .on("postgres_changes", listen(source.rooms, "id"), onChange)
                .on(
                    "postgres_changes",
                    listen(source.players, "room_id"),
                    onChange,
                )
                .on(
                    "postgres_changes",
                    listen(source.answers, "room_id"),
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
            clearTimeout(coalesceTimer);
            document.removeEventListener("visibilitychange", onVisible);
            if (channel) void supabase.removeChannel(channel);
        };
    }, [code, source]);

    return state;
}
