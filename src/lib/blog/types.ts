export type Article = {
  title: string;
  slug: string;
  body: string;
  summary: string;
  cover: string;
  alt: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
};
export type Snapshot = { slug: string; revision: number; published_at: string };
export type Entry = {
  id: string;
  revision: number;
  edited_at: string;
  content: Pick<Article, "title" | "slug" | "cover" | "tags" | "summary">;
  blog_posts: Snapshot | null;
  blog_metrics: { views: number; finishes: number } | null;
};
export type WorkingCopy = Entry & { content: Article };
export type Mode = "draft" | "publish" | "schedule" | "unpublish";
export type Save = { id: string; revision: number; content: Article; mode: Mode; when?: string };
export type Media = { name: string; url: string; bytes: number };
export type Result<T> = { data: T; error?: never } | { error: string; data?: never };
export type Workspace = { email: string; entries: Entry[] };
export const bucket = "blog-media";
export const empty: Article = {
  title: "",
  slug: "",
  summary: "",
  cover: "",
  alt: "",
  body: "",
  tags: [],
  seoTitle: "",
  seoDescription: "",
};
export function fresh(): WorkingCopy {
  return {
    id: crypto.randomUUID(),
    revision: 0,
    edited_at: new Date().toISOString(),
    content: { ...empty },
    blog_posts: null,
    blog_metrics: null,
  };
}
export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 100)
    .replace(/^-|-$/g, "");
}
export function stateOf(post: Snapshot | null) {
  return !post ? "Draft" : Date.parse(post.published_at) > Date.now() ? "Scheduled" : "Published";
}
export function publishIssue(c: Article) {
  if (!c.title.trim()) return "Give your article a title first.";
  if (!c.slug || slugify(c.slug) !== c.slug)
    return "Choose a URL using lowercase letters, numbers and hyphens.";
  if (!c.body.replace(/<[^>]*>|&nbsp;/g, "").trim() && !c.body.includes("<img "))
    return "Add some content before publishing.";
  if (!c.summary.trim()) return "Add a short summary for the blog listing.";
  if (c.cover && !c.alt.trim()) return "Describe the cover image for screen readers.";
  return "";
}
