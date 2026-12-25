import { getPost, postDate } from "@/data/blog";
import { configured } from "@/lib/blog/supabase";

// This always uses the public reader and the same sanitization as /blog/[slug].
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/blog/read/[slug]">,
) {
  const { slug } = await params;
  const { source, metadata } = await getPost(slug);
  return Response.json(
    {
      source,
      metadata,
      date: postDate(metadata.publishedAt),
      track: configured,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
