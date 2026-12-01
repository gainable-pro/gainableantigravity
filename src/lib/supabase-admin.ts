import { createClient } from "@supabase/supabase-js";

if (typeof window !== "undefined") {
    throw new Error("SECURITY: src/lib/supabase-admin.ts cannot be imported in client-side code.");
}

const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://example.supabase.co";

// Prefer server-only SUPABASE_SERVICE_ROLE_KEY in production; fallback to anon key locally so local dev works seamlessly
const supabaseServerKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "example-key";

export const supabaseAdmin = createClient(supabaseUrl, supabaseServerKey, {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
    },
});
