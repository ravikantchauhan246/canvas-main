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
};

function getMDXFiles(dir: string) {
  return fs.readdirSync(dir).filter((file) => path.extname(file) === ".mdx");
}

export async function markdownToHTML(markdown: string) {
  const p = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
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

export const getPost = cache(async (slug: string) => {
  const { content, metadata } = readPost(slug);
  return { source: await markdownToHTML(content), metadata };
});

export function getBlogPosts() {
  return getMDXFiles("content").map((file) => {
    const slug = path.basename(file, ".mdx");
    return { slug, metadata: readPost(slug).metadata };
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
