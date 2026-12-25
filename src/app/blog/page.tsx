import { Tags } from "./presentation";
import Link from "next/link";
import { ArrowUpRight, ArrowLeft } from "lucide-react";
import { getBlogPosts, postDate } from "@/data/blog";

export const metadata = {
  title: "Blog",
  description: "My thoughts on software development, life, and more.",
  alternates: { canonical: "/blog" },
};

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = await getBlogPosts();
  return (
    <main id="main" className="reading">
      <Link href="/" className="text-link">
        <ArrowLeft size={18} /> Back home
      </Link>
      <h1>
        Blog<span>.</span>
      </h1>
      <p className="blog-summary">{metadata.description}</p>
      {posts.length === 0 && <p className="post">No articles published yet.</p>}
      {posts
        .sort((a, b) => b.metadata.publishedAt.localeCompare(a.metadata.publishedAt))
        .map(({ slug, metadata: post }) => (
          <Link key={slug} className="post" href={`/blog/${slug}`}>
            <time className="post-date" dateTime={post.publishedAt}>
              {postDate(post.publishedAt)}
            </time>
            <h2>
              {post.title} <ArrowUpRight />
            </h2>
            <p>{post.summary}</p>
            <Tags tags={post.tags} />
          </Link>
        ))}
    </main>
  );
}
