import { configured, reader } from "@/lib/blog/supabase";
import { highlightAutoBlocks, renderHTML, safeImage } from "@/lib/blog/content";
import type { Article } from "@/lib/blog/types";
import { cache } from "react";
import { notFound } from "next/navigation";
import fs from "fs";
import matter from "gray-matter";
import path from "path";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

type Metadata = {
  title: string;
  publishedAt: string;
  summary: string;
  image?: string;
  alt?: string;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
};

function getMDXFiles(dir: string) {
  return fs.readdirSync(dir).filter((file) => path.extname(file) === ".mdx");
}

export async function markdownToHTML(markdown: string) {
  const p = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(highlightAutoBlocks)
    .use(rehypePrettyCode, {
      // https://rehype-pretty.pages.dev/#usage
      theme: {
        light: "min-light",
        dark: "min-dark",
      },
      keepBackground: false,
    })
    .use(rehypeStringify)
    .process(markdown);

  return p.toString();
}

const readPost = cache((slug: string) => {
  if (!getMDXFiles("content").includes(slug + ".mdx")) notFound();
  const filePath = path.join("content", `${slug}.mdx`);
  const { content, data } = matter(fs.readFileSync(filePath, "utf-8"));
  return { content, metadata: data as Metadata };
});

function metadata(
  content: Omit<Article, "body">,
  publishedAt: string,
): Metadata {
  return {
    title: content.title,
    summary: content.summary,
    publishedAt,
    tags: content.tags,
    alt: content.alt,
    image: safeImage(content.cover) ? content.cover : undefined,
    seoTitle: content.seoTitle,
    seoDescription: content.seoDescription,
  };
}

export const getPost = cache(async (slug: string) => {
  if (!configured) {
    const { content, metadata } = readPost(slug);
    return { source: await markdownToHTML(content), metadata };
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) notFound();
  const { data, error } = await reader()
    .from("blog_posts")
    .select("content,published_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("Could not load this article.");
  if (!data) notFound();
  return {
    source: await renderHTML(data.content.body),
    metadata: metadata(data.content, data.published_at),
  };
});

export async function getBlogPosts(limit?: number) {
  if (!configured)
    return getMDXFiles("content")
      .map((file) => {
        const slug = path.basename(file, ".mdx");
        return { slug, metadata: readPost(slug).metadata };
      })
      .sort((a, b) =>
        b.metadata.publishedAt.localeCompare(a.metadata.publishedAt),
      )
      .slice(0, limit);
  // Only the latest-post preview needs to reserve space for a cover.
  const fields =
    "slug,published_at,title:content->>title,summary:content->>summary,tags:content->tags";
  const posts = reader().from("blog_posts");
  const query = (
    limit === 1 ? posts.select(`${fields},cover:content->>cover`) : posts.select(fields)
  ).order("published_at", { ascending: false });
  const { data, error } = await (limit ? query.limit(limit) : query);
  if (error) throw new Error("Could not load the blog.");
  return data.map((row) => {
    const { slug, title, summary, published_at, tags } = row;
    const image = "cover" in row && typeof row.cover === "string" && safeImage(row.cover)
      ? row.cover
      : undefined;
    return {
      slug: slug as string,
      metadata: { title, summary, publishedAt: published_at, tags, image } as Metadata,
    };
  });
}

export function postDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
