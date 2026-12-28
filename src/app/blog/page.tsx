import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import Link from "next/link";
import { Tags } from "./presentation";
import { BlogStatus, PostSkeleton } from "./feedback";
import { BlogIcon, BlogLink } from "./blog-link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { getBlogPosts, postDate } from "@/data/blog";

export const metadata = pageMetadata({
  title: "Salesforce and Software Development Blog",
  description:
    "Ravikant Chauhan’s blog about Salesforce, Apex, Lightning Web Components and software development.",
  path: "/blog",
});

export const dynamic = "force-dynamic";

export default function BlogPage() {
  return (
    <main id="main" className="reading">
      <Link href="/" className="text-link">
        <ArrowLeft size={18} /> Back home
      </Link>
      <h1>
        Blog<span>.</span>
      </h1>
      <p className="blog-summary">My thoughts on software development, life, and more.</p>
      <Suspense fallback={<ArchiveSkeleton />}>
        <Posts />
      </Suspense>
    </main>
  );
}

function ArchiveSkeleton() {
  return (
    <>
      <div className="post">
        <BlogStatus>Loading articles…</BlogStatus>
        <PostSkeleton />
      </div>
      <div className="post">
        <PostSkeleton />
      </div>
    </>
  );
}

async function Posts() {
  const posts = await getBlogPosts();
  if (!posts.length) return <p className="post">No articles published yet.</p>;
  return posts.map(({ slug, metadata: post }) => (
    <BlogLink key={slug} className="post" href={`/blog/${slug}`} prefetch={false}>
      <time className="post-date" dateTime={post.publishedAt}>
        {postDate(post.publishedAt)}
      </time>
      <h2>
        {post.title}
        <BlogIcon>
          <ArrowUpRight />
        </BlogIcon>
      </h2>
      <p>{post.summary}</p>
      <Tags tags={post.tags} />
    </BlogLink>
  ));
}
