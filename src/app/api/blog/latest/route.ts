import { getBlogPosts, postDate } from "@/data/blog";

// Keep the homepage static. Only fetch the label when the reader approaches the disk.
export async function GET() {
  const [post] = await getBlogPosts(1);
  return Response.json(
    post
      ? {
          slug: post.slug,
          title: post.metadata.title,
          publishedAt: post.metadata.publishedAt,
          date: postDate(post.metadata.publishedAt),
          tags: post.metadata.tags,
          hasCover: Boolean(post.metadata.image),
        }
      : null,
    { headers: { "Cache-Control": "no-store" } },
  );
}
