"use server";

import { revalidatePath } from "next/cache";
import { canDemo, session } from "@/lib/blog/supabase";
import { cleanArticle, renderHTML } from "@/lib/blog/content";
import {
  bucket,
  publishIssue,
  type Entry,
  type Media,
  type Result,
  type Save,
  type WorkingCopy,
  type Workspace,
} from "@/lib/blog/types";

type Client = Awaited<ReturnType<typeof session>>;
const summary =
  "id,revision,edited_at,title:content->>title,slug:content->>slug,cover:content->>cover,summary:content->>summary,tags:content->tags,blog_posts(slug,published_at,revision),blog_metrics(views,finishes)";
const fields =
  "id,revision,edited_at,content,blog_posts(slug,published_at,revision),blog_metrics(views,finishes)";
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
class Issue extends Error {}
async function action<T>(
  perform: (db: Client, email: string) => Promise<T>,
  credentials?: { email: string; password: string },
): Promise<Result<T>> {
  try {
    const db = await session();
    if (credentials) {
      const { error } = await db.auth.signInWithPassword(credentials);
      if (error) return { error: "Check your email and password and try again." };
    }
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user?.email) return { error: "Sign in to continue." };
    const { data: allowed, error } = await db.rpc("is_blog_owner");
    if (error) return { error: "Can't verify access. Check the Supabase project and blog setup." };
    if (allowed !== true) {
      await db.auth.signOut({ scope: "local" });
      return { error: "This account does not have access to the blog." };
    }
    return { data: await perform(db, user.email) };
  } catch (e) {
    if (e instanceof Issue) return { error: e.message };
    return { error: "Unable to reach the blog. Check your connection and try again." };
  }
}
async function dashboard(db: Client, email: string): Promise<Workspace> {
  const { data, error } = await db
    .from("blog_drafts")
    .select(summary)
    .order("edited_at", { ascending: false });
  if (error) throw new Issue("Couldn’t load articles. Check your Supabase setup.");
  const entries: Entry[] = data.map(({ title, slug, cover, summary, tags, ...rest }) => ({
    ...rest,
    content: { title, slug, cover, summary, tags },
  })) as unknown as Entry[];
  return { email, entries };
}
export async function loadWorkspace() {
  return action(dashboard);
}
export async function signIn(email: string, password: string): Promise<Result<Workspace>> {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.length > 320 ||
    password.length > 4096
  )
    return { error: "Invalid sign-in details." };
  return action(dashboard, { email: email.trim(), password });
}
export async function signOut(): Promise<Result<boolean>> {
  try {
    const db = await session();
    const { error } = await db.auth.signOut({ scope: "local" });
    if (!error) return { data: true };
  } catch {}
  return { error: "Sign out failed. Try again." };
}

async function read(db: Client, id: string): Promise<WorkingCopy> {
  const { data, error } = await db.from("blog_drafts").select(fields).eq("id", id).single();
  if (error) throw new Issue("Couldn’t open this article. Refresh your list and try again.");
  return data as unknown as WorkingCopy;
}
export async function openArticle(id: string) {
  return action((db) => read(db, id));
}

export async function saveArticle(input: Save) {
  return action(async (db) => {
    if (
      !uuid.test(input.id) ||
      !Number.isSafeInteger(input.revision) ||
      input.revision < 0 ||
      !["draft", "unpublish", "publish", "schedule"].includes(input.mode)
    )
      throw new Issue("Invalid save request.");
    let doc;
    try {
      doc = cleanArticle(input.content);
    } catch {
      throw new Issue(
        "Check your images, tags and text lengths. Articles can contain up to 250,000 HTML characters.",
      );
    }
    if (input.mode === "publish" || input.mode === "schedule") {
      const message = publishIssue(doc);
      if (message) throw new Issue(message);
    }
    if (input.mode === "schedule" && (!input.when || !(Date.parse(input.when) > Date.now())))
      throw new Issue("Choose a future publication time.");
    const { error } = await db.rpc("save_blog_article", {
      article_id: input.id,
      expected_revision: input.revision,
      document: doc,
      operation: input.mode,
      publish_time: input.mode === "schedule" ? input.when : null,
    });
    if (error?.code === "23505")
      throw new Issue("That article URL is already taken. Change it in Post settings.");
    if (error?.message === "revision_conflict")
      throw new Issue("Another tab changed this article. Copy your edits before reloading.");
    if (error) throw new Issue("Couldn’t save your changes. Please try again.");
    if (input.mode !== "draft") revalidatePath("/blog", "layout");
    const copy = await read(db, input.id);
    if (copy.revision !== input.revision + 1)
      throw new Issue("Another tab just updated this article. Copy your edits before reloading.");
    return copy;
  });
}
export async function deleteArticle(id: string, revision: number) {
  return action(async (db) => {
    const { data, error } = await db
      .from("blog_drafts")
      .delete()
      .eq("id", id)
      .eq("revision", revision)
      .select("id")
      .single();
    if (error || !data)
      throw new Issue("Couldn’t delete this version. Refresh your list and try again.");
    revalidatePath("/blog", "layout");
    return true;
  });
}
export async function previewArticle(body: string): Promise<Result<string>> {
  if (typeof body !== "string" || body.length > 500000)
    return { error: "This article is too large to preview." };
  if (canDemo) return { data: await renderHTML(body, true) };
  return action(() => renderHTML(body));
}
export async function listMedia() {
  return action(async (db) => {
    const storage = db.storage.from(bucket);
    const files: Media[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await storage.list("", {
        limit: 100,
        offset,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error) throw new Issue("Couldn’t load images. Check the blog-media bucket.");
      for (const item of data) {
        if (item.id)
          files.push({
            name: item.name,
            url: storage.getPublicUrl(item.name).data.publicUrl,
            bytes: item.metadata?.size || 0,
          });
      }
      if (data.length < 100) return files;
    }
  });
}
export async function uploadMedia(form: FormData) {
  return action(async (db) => {
    const image = form.get("file");
    if (!(image instanceof File) || image.size > 3145728)
      throw new Issue("Choose an image up to 3 MB.");
    const b = new Uint8Array(await image.slice(0, 12).arrayBuffer());
    const starts = (...numbers: number[]) => numbers.every((v, i) => v === b[i]);
    const type = starts(255, 216, 255)
      ? "jpeg"
      : starts(137, 80, 78, 71, 13, 10, 26, 10)
        ? "png"
        : starts(71, 73, 70, 56)
          ? "gif"
          : starts(82, 73, 70, 70) && String.fromCharCode(...b.slice(8)) === "WEBP"
            ? "webp"
            : "";
    if (!type || image.type !== "image/" + type)
      throw new Issue("Use a PNG, JPEG, WebP or GIF image.");
    const name =
      crypto.randomUUID() +
      "-" +
      (image.name
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-z0-9_-]/gi, "-")
        .slice(0, 65) || "image") +
      "." +
      type;
    const storage = db.storage.from(bucket);
    const { error } = await storage.upload(name, image, { contentType: image.type, upsert: false });
    if (error) throw new Issue("Upload failed. Check the storage bucket and try again.");
    return { name, url: storage.getPublicUrl(name).data.publicUrl, bytes: image.size };
  });
}
export async function deleteMedia(name: string) {
  return action(async (db) => {
    if (!/^[a-z0-9_-]+\.(png|jpeg|webp|gif)$/i.test(name)) throw new Issue("Invalid image.");
    const storage = db.storage.from(bucket);
    const url = storage.getPublicUrl(name).data.publicUrl;
    for (const table of ["blog_drafts", "blog_posts"]) {
      const { data, error } = await db
        .from(table)
        .select("id")
        .or('content->>cover.eq."' + url + '",content->>body.like."*' + name + '*"')
        .limit(1);
      if (error) throw new Issue("Couldn’t check image usage.");
      if (data.length) throw new Issue("This image is still used in a post or draft.");
    }
    const { error } = await storage.remove([name]);
    if (error) throw new Issue("Couldn’t remove the image.");
    return true;
  });
}
