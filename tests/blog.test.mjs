import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { cleanArticle, cleanHTML, renderHTML, safeImage } from "../src/lib/blog/content.ts";
import { empty, slugify, publishIssue } from "../src/lib/blog/types.ts";

const owner = "00502101-3521-4890-9be4-a7cd7bd73431";
const other = "00502101-3521-4890-9be4-a7cd7bd73432";
const id = "00502101-3521-4890-9be4-a7cd7bd73433";

test("blog migration, content lifecycle and role boundaries", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
  create table auth.users(id uuid primary key);
  insert into auth.users values ('${owner}'), ('${other}');
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(bucket_id text,name text);
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated,anon;
  grant all on storage.objects to authenticated,anon;
 `);
  const migration = await readFile(new URL("../supabase/blog.sql", import.meta.url), "utf8");
  await db.exec(migration);
  await db.exec(migration);
  await db.exec(`insert into private.blog_owners values ('${owner}');`);
  const role = async (uid) =>
    db.exec(`reset role;set app.uid = '${uid || ""}';set role ${uid ? "authenticated" : "anon"};`);
  const rows = async (q) => (await db.query(q)).rows;
  const visible = () =>
    rows("select slug,content->>'title' as title from blog_posts order by slug");
  const save = (rev, mode, title, when = null, slug = "example") =>
    db.query("select save_blog_article($1,$2,$3,$4,$5)", [
      id,
      rev,
      JSON.stringify({ title, slug }),
      mode,
      when,
    ]);
  await role();
  const seed = [{ slug: "hello-world", title: "Hello World" }];
  assert.deepEqual(await visible(), seed);
  await assert.rejects(rows("select * from blog_drafts"), /permission denied/);
  await assert.rejects(save(0, "publish", "private"), /permission denied/);
  await role(other);
  assert.equal((await rows("select is_blog_owner() as owner"))[0].owner, false);
  assert.equal((await rows("select * from blog_drafts")).length, 0);
  await assert.rejects(save(0, "draft", "private"), /insufficient_privilege|permission denied/i);
  await assert.rejects(
    rows("insert into storage.objects values('blog-media','no')"),
    /row-level security/,
  );
  await role(owner);
  await rows("insert into storage.objects values('blog-media','ok')");
  await save(0, "draft", "private");
  await role();
  assert.deepEqual(await visible(), seed);
  await role(owner);
  await save(1, "schedule", "future", "2099-08-16T08:00:00Z");
  await role();
  assert.deepEqual(await visible(), seed);
  await role(other);
  assert.deepEqual(await visible(), seed);
  await role(owner);
  await assert.rejects(save(1, "draft", "stale"), /revision_conflict/);
  await assert.rejects(save(2, "publish", "duplicate", null, "hello-world"), /duplicate key/);
  await save(2, "publish", "public");
  await save(3, "draft", "unapproved edits");
  await role();
  assert.deepEqual(await visible(), [{ slug: "example", title: "public" }, ...seed]);
  await rows("select blog_read_event('example',false)");
  await rows("select blog_read_event('example',true)");
  await assert.rejects(rows("select * from blog_metrics"), /permission denied/);
  await role(owner);
  assert.deepEqual(await rows("select views,finishes from blog_metrics"), [
    { views: 1, finishes: 1 },
  ]);
  await save(4, "unpublish", "private again");
  await role();
  assert.deepEqual(await visible(), seed);
  await role(owner);
  await save(5, "publish", "new version");
  await db.exec(`delete from blog_drafts where id='${id}'`);
  assert.deepEqual(await visible(), seed);
  assert.deepEqual(await rows("select * from blog_metrics"), []);
});

test("post validation allows partial drafts and requires publishable content", () => {
  const draft = cleanArticle({
    ...empty,
    title: "  Testing LWC & Apex   ",
    tags: ["Apex", "Apex", " LWC "],
  });
  assert.equal(draft.title, "Testing LWC & Apex");
  assert.deepEqual(draft.tags, ["Apex", "LWC"]);
  const slug = slugify(draft.title);
  assert.equal(slug, "testing-lwc-apex");
  assert.ok(publishIssue(draft));
  const ready = { ...draft, slug, body: "<p>Working</p>", summary: "Test" };
  assert.equal(publishIssue(ready), "");
  assert.ok(publishIssue({ ...ready, body: "<p>&nbsp;</p>" }));
  assert.ok(publishIssue({ ...ready, slug: ".." }));
  assert.ok(publishIssue({ ...ready, cover: "example.png" }));
  assert.throws(() => cleanArticle({ ...ready, title: "X".repeat(161) }));
});

test("previews and published HTML preserve code and remove unsafe markup", async (t) => {
  const old = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = "https://project.supabase.co";
  t.after(() => {
    if (old === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = old;
  });
  const src = process.env.SUPABASE_URL + "/storage/v1/object/public/blog-media/example.png";
  assert.ok(safeImage(src));
  assert.equal(safeImage(src.replace("project.", "wrong.")), false);
  assert.equal(safeImage(src.replace("blog-media", "other")), false);
  const html = cleanHTML(
    '<script>alert(1)</script><a href="javascript:bad">link</a><img src="https://wrong.site/x.png"><img src="' +
      src +
      '" alt="image" onerror="bad"><p style="color:red">text</p>',
  );
  assert.doesNotMatch(html, /script|wrong.site|onerror|style=/);
  assert.match(html, /alt="image"/);
  const code = await renderHTML(
    '<pre><code class="language-apex">public class Example {}</code></pre>',
  );
  assert.match(code, /data-language="apex"/);
  assert.match(code, /--shiki-dark/);
  assert.match(code, /Example/);
});
