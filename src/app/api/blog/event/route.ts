import { configured, reader } from "@/lib/blog/supabase";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") || "";
  const event = url.searchParams.get("event");
  if (
    !configured ||
    request.headers.get("sec-fetch-site") !== "same-origin" ||
    slug.length > 100 ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    !["view", "finish"].includes(event || "")
  )
    return new Response(null, { status: 400 });
  const { error } = await reader().rpc("blog_read_event", {
    article_slug: slug,
    finished: event === "finish",
  });
  return new Response(null, { status: error ? 503 : 204 });
}
