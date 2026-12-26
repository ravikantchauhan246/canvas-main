import "server-only";
import { unstable_cache } from "next/cache";
import original from "@/data/portfolio.json";
import { configured, reader } from "./blog/supabase";
import { readPublished } from "./portfolio";

export const portfolioTag = "portfolio-published";
export const logoBase = configured
  ? process.env.SUPABASE_URL!.trim().replace(/\/$/, "") +
    "/storage/v1/object/public/portfolio-logos/"
  : "";

// Cache the anonymous projection only. Never use the studio session on a public page.
const load = unstable_cache(
  async () => {
    const { data, error } = await reader()
      .rpc("published_portfolio")
      .abortSignal(AbortSignal.timeout(3500));
    if (error) throw new Error(error.code);
    return readPublished(data);
  },
  [portfolioTag, logoBase],
  { tags: [portfolioTag], revalidate: 300 },
);

export async function portfolio() {
  if (configured) {
    try {
      return await load();
    } catch {
      console.warn(
        "Portfolio data unavailable. Serving the original portfolio.",
      );
    }
  }
  return original;
}
