import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

// Lazy so that prerendering does not crash when env vars are missing at build time.
export function getSupabase(): SupabaseClient {
    if (client) return client;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !publishableKey) {
        throw new Error(
            "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        );
    }
    client = createClient(url, publishableKey);
    return client;
}

let pendingUserId: Promise<string> | null = null;

async function signIn(): Promise<string> {
    const { auth } = getSupabase();
    const { data } = await auth.getSession();
    if (data.session) return data.session.user.id;
    const { data: created, error } = await auth.signInAnonymously();
    if (error) throw error;
    if (!created.user) throw new Error("Anonymous sign-in returned no user");
    return created.user.id;
}

// Anonymous identity of this device, kept in localStorage by Supabase. Shared promise:
// concurrent callers must not create several identities.
export function ensureUserId(): Promise<string> {
    pendingUserId ??= signIn().finally(() => {
        pendingUserId = null;
    });
    return pendingUserId;
}
