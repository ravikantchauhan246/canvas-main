// Only used in development without Supabase. Nothing here talks to the public blog.
import type { Media, WorkingCopy } from "@/lib/blog/types";
import { empty } from "@/lib/blog/types";
import type { BlogAPI } from "./ui";
import { previewArticle } from "./actions";
const postsKey = "rc-blog-demo-1",
  imagesKey = postsKey + "-images";
const start = "2024-06-18T00:00:00Z";
const original: WorkingCopy = {
  id: "example",
  revision: 1,
  edited_at: start,
  blog_posts: { slug: "hello-world", revision: 1, published_at: start },
  blog_metrics: null,
  content: {
    ...empty,
    title: "Hello World",
    summary: "My first post on my new blog.",
    slug: "hello-world",
    body: '<p>Hi there!</p><pre><code class="language-jsx">console.log("Hello World");</code></pre><table><tbody><tr><th>Header 1</th><th>Header 2</th></tr><tr><td>Cell 1</td><td>Cell 2</td></tr><tr><td>Cell 3</td><td>Cell 4</td></tr></tbody></table>',
  },
};
const posts = (): WorkingCopy[] =>
  JSON.parse(localStorage.getItem(postsKey) ?? "null") ?? [original];
const images = (): Media[] => JSON.parse(localStorage.getItem(imagesKey) ?? "[]");
export const demoAPI: BlogAPI = {
  async loadWorkspace() {
    return { data: { email: "Local preview", entries: posts() } };
  },
  async openArticle(id) {
    const item = posts().find((p) => p.id === id);
    return item ? { data: item } : { error: "Article no longer exists." };
  },
  async saveArticle({ id, content, revision, when, mode }) {
    const all = posts(),
      old = all.find((p) => p.id === id);
    if ((old?.revision ?? 0) !== revision) return { error: "Another tab has changed the article." };
    const edited_at = new Date().toISOString();
    const existing = old?.blog_posts,
      live = existing && existing.published_at <= edited_at;
    if (
      (mode === "publish" || mode === "schedule") &&
      all.some((p) => p.id !== id && p.blog_posts?.slug === content.slug)
    )
      return { error: "This URL is already taken." };
    const item: WorkingCopy = {
      id,
      content,
      edited_at,
      revision: revision + 1,
      blog_metrics: null,
      blog_posts:
        mode === "draft"
          ? (existing ?? null)
          : mode === "unpublish"
            ? null
            : {
                slug: content.slug,
                revision: revision + 1,
                published_at:
                  mode === "schedule" ? when! : live ? existing.published_at : edited_at,
              },
    };
    try {
      localStorage.setItem(postsKey, JSON.stringify([item, ...all.filter((p) => p.id !== id)]));
    } catch {
      return { error: "Local storage is full. Remove large images and retry." };
    }
    return { data: item };
  },
  async deleteArticle(id, revision) {
    if (posts().find((p) => p.id === id)?.revision !== revision)
      return { error: "Refresh before deleting this article." };
    localStorage.setItem(postsKey, JSON.stringify(posts().filter((p) => p.id !== id)));
    return { data: true };
  },
  async listMedia() {
    return { data: images() };
  },
  async uploadMedia(form) {
    const file = form.get("file") as File;
    if (file.size > 220000)
      return { error: "Local preview supports small images up to 220 KB. Supabase supports 3 MB." };
    const url = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    const item = { name: crypto.randomUUID() + "-" + file.name, url, bytes: file.size };
    localStorage.setItem(imagesKey, JSON.stringify([item, ...images()]));
    return { data: item };
  },
  async deleteMedia(name) {
    const url = images().find((f) => f.name === name)?.url;
    if (url && posts().some((p) => p.content.body.includes(url) || p.content.cover === url))
      return { error: "This image is still in use." };
    localStorage.setItem(imagesKey, JSON.stringify(images().filter((i) => i.name !== name)));
    return { data: true };
  },
  previewArticle,
};
