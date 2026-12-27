import { configured } from "@/lib/blog/supabase";
import { Tags, Cover } from "../presentation";
import { ReadTracker } from "../tracker";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPost, postDate } from "@/data/blog";
import { JsonLd } from "@/components/json-ld";
import { author, pageMetadata, site } from "@/lib/seo";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { metadata: post } = await getPost(slug);
  return pageMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.summary,
    path: `/blog/${slug}`,
    publishedAt: post.publishedAt,
    image: post.image,
    alt: post.alt,
    tags: post.tags,
  });
}

export default async function Blog({ params }: Props) {
  const { slug } = await params;
  const {
    source,
    metadata: { title, publishedAt, summary, image, tags, alt },
  } = await getPost(slug);
  const url = `${site.url}/blog/${slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    datePublished: publishedAt,
    description: summary,
    image: image && new URL(image, site.url).href,
    url,
    mainEntityOfPage: url,
    author,
  };
  return (
    <main className="reading" id="main">
      <JsonLd data={schema} />
      <Link className="text-link" href="/blog">
        <ArrowLeft size={18} /> All posts
      </Link>
      <h1>
        {title}
        <span>.</span>
      </h1>
      <time dateTime={publishedAt} className="post-date">
        {postDate(publishedAt)}
      </time>
      <Tags tags={tags} />
      {image && <Cover src={image} alt={alt || ""} />}
      <article className="prose" dangerouslySetInnerHTML={{ __html: source }} />
      {configured && <ReadTracker slug={slug} />}
    </main>
  );
}
