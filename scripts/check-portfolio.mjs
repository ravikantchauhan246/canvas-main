// Read-only deployment smoke test. Use the same anonymous role as the website,
// without its cache or bundled fallback. Never log credentials or response data.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
if (!url || !key?.startsWith("sb_publishable_")) {
  throw new Error(
    "Portfolio verification needs the Supabase URL and publishable key.",
  );
}

const db = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
const { data, error } = await db
  .rpc("published_portfolio")
  .abortSignal(AbortSignal.timeout(10000));
if (error)
  throw new Error(
    "Cannot read published_portfolio. Check the migration and public read grant.",
  );

for (const [section, required] of [
  ["experience", ["company", "title", "start", "description"]],
  ["skills", ["name", "category", "description", "icon", "color"]],
]) {
  const items = data?.[section];
  if (
    !Array.isArray(items) ||
    !items.length ||
    !items.every(
      (item) =>
        required.every(
          (field) => typeof item?.[field] === "string" && item[field].trim(),
        ) && !("draft" in item || "history" in item || "archived" in item),
    )
  )
    throw new Error(
      "Expected published " + section + " entries without private fields.",
    );
}
console.log("Public portfolio query passed.");
