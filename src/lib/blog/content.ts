import sanitizeHtml from "sanitize-html";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import pretty from "rehype-pretty-code";
import stringify from "rehype-stringify";
import { lowlight } from "./highlight.mjs";
import type { Article } from "./types";

export function safeImage(src: string, demo = false) {
  if (typeof src !== "string") return false;
  if (demo && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src)) return true;
  try {
    const u = new URL(src);
    return (
      u.origin === new URL(process.env.SUPABASE_URL!).origin &&
      /^\/storage\/v1\/object\/public\/blog-media\/[a-zA-Z0-9._-]+$/.test(u.pathname) &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
    );
  } catch {
    return false;
  }
}

export function cleanHTML(html: string, demo = false) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "h2",
      "h3",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "hr",
      "br",
      "pre",
      "code",
      "img",
      "table",
      "thead",
      "tbody",
      "tr",
      "td",
      "th",
    ],
    allowedAttributes: {
      a: ["href", "rel"],
      img: ["src", "alt", "title"],
      code: ["class"],
      td: ["rowspan", "colspan"],
      th: ["rowspan", "colspan"],
      ol: ["start"],
    },
    allowedClasses: { code: [/^language-[a-z0-9+#-]{1,25}$/i] },
    allowedSchemes: ["https", "http", "mailto"],
    allowedSchemesByTag: { img: demo ? ["data"] : ["https", "http"] },
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }) },
    exclusiveFilter: (frame) => frame.tag === "img" && !safeImage(frame.attribs.src, demo),
    nestingLimit: 32,
  });
}

// Tiptap's automatic highlighting is an editor decoration, not saved HTML.
// Recreate it on sanitized text nodes. Explicit languages stay with Shiki.
export function highlightAutoBlocks() {
  type Tree = ReturnType<typeof lowlight.highlight>;
  function visit(node: Tree | Tree["children"][number]) {
    if (node.type === "root") return node.children.forEach(visit);
    if (node.type !== "element") return;
    if (node.tagName !== "pre") return node.children.forEach(visit);

    const [code] = node.children;
    if (code?.type !== "element" || code.tagName !== "code" || code.properties.className) return;
    const [text] = code.children;
    if (code.children.length !== 1 || text.type !== "text") return;
    const { children } = lowlight.highlightAuto(text.value);
    if (children.every((token) => token.type === "text" || token.type === "element")) {
      code.children = children;
    }
  }
  return visit;
}

export async function renderHTML(html: string, demo = false) {
  const result = await unified()
    .use(rehypeParse, { fragment: true })
    .use(highlightAutoBlocks)
    .use(pretty, { theme: { light: "min-light", dark: "min-dark" }, keepBackground: false })
    .use(stringify)
    .process(cleanHTML(html, demo));
  return String(result);
}
export function cleanArticle(input: Article): Article {
  function field(value: string, max: number) {
    if (typeof value !== "string" || value.length > max) throw new Error("invalid_field");
    return value.trim();
  }
  if (!Array.isArray(input.tags) || input.tags.length > 10) throw new Error("invalid_field");
  const cover = field(input.cover, 1500);
  if (cover && !safeImage(cover)) throw new Error("invalid_cover");
  return {
    title: field(input.title, 160),
    slug: field(input.slug, 100),
    body: cleanHTML(field(input.body, 250000)),
    summary: field(input.summary, 320),
    tags: [...new Set(input.tags.map((tag) => field(tag, 32)).filter(Boolean))],
    seoTitle: field(input.seoTitle, 100),
    seoDescription: field(input.seoDescription, 200),
    cover,
    alt: field(input.alt, 180),
  };
}
