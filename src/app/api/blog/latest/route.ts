import { getBlogPosts } from "@/data/blog";

// Keep the homepage static. Only fetch the label when the reader approaches the disk.
export async function GET() {
  const [post] = await getBlogPosts(1);
  return Response.json(
    post
      ? {
          slug: post.slug,
          title: post.metadata.title,
          publishedAt: post.metadata.publishedAt,
        }
      : null,
    { headers: { "Cache-Control": "no-store" } },
  );
}
