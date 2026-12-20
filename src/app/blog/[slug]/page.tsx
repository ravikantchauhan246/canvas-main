import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getBlogPosts, getPost, postDate } from "@/data/blog";
import { DATA } from "@/data/resume";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return getBlogPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const {
    metadata: { title, summary, publishedAt, image },
  } = await getPost(slug);
  const url = `${DATA.url}/blog/${slug}`;
  const images = image ? [new URL(image, DATA.url).href] : ["/portfolio.png"];
  return {
    title,
    description: summary,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: summary,
      type: "article",
      publishedTime: publishedAt,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: summary,
      images,
    },
  };
}

export default async function Blog({ params }: Props) {
  const { slug } = await params;
  const {
    source,
    metadata: { title, publishedAt, summary, image },
  } = await getPost(slug);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    datePublished: publishedAt,
    description: summary,
    image: image && new URL(image, DATA.url).href,
    url: `${DATA.url}/blog/${slug}`,
    author: { "@type": "Person", name: DATA.name },
  };
  return (
    <main className="reading" id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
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
      <article className="prose" dangerouslySetInnerHTML={{ __html: source }} />
    </main>
  );
}
