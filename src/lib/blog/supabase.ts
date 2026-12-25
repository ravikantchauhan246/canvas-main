import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
export const configured = Boolean(url && key);
export const canDemo = process.env.NODE_ENV === "development" && !url && !key;

function settings() {
  if (!url || !key || !key.startsWith("sb_publishable_")) {
    throw new Error("Set SUPABASE_URL and the Supabase publishable key.");
  }
  return { url, key };
}

// Public requests never inherit an admin session or see its draft/scheduled content.
export function reader() {
  const { url, key } = settings();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

// Only called from uncached POST server actions, which can persist session refreshes.
export async function session() {
  const { url, key } = settings();
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (changes) => {
        for (const { name, value, options } of changes) {
          jar.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/admin",
          });
        }
      },
    },
  });
}
