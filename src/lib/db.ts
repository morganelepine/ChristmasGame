import { getSupabase } from "./supabase";

// Error with a message that can be shown to the players as is.
export class GameError extends Error {}

type DbError = { code?: string; message: string };

// Postgres error code → message for the players.
type Messages = Record<string, string>;

// Raised by our SQL functions with a message written for the players.
const USER_MESSAGE_CODE = "GA001";

function fail(error: DbError, messages: Messages = {}): never {
    if (error.code === USER_MESSAGE_CODE) throw new GameError(error.message);
    throw new GameError(
        messages[error.code ?? ""] ?? `Erreur : ${error.message}`,
    );
}

export async function rpc<T = unknown>(
    name: string,
    params: Record<string, unknown>,
    messages?: Messages,
): Promise<T> {
    const { data, error } = await getSupabase().rpc(name, params);
    if (error) fail(error, messages);
    return data as T;
}

// Awaits a table query (insert, update…) and turns its error into a GameError.
export async function execute<T>(
    query: PromiseLike<{ data: T; error: DbError | null }>,
    messages?: Messages,
): Promise<T> {
    const { data, error } = await query;
    if (error) fail(error, messages);
    return data;
}
