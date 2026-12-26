import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { validate, readPublished, blank } from "../src/lib/portfolio.ts";

const source = (path) =>
  readFile(new URL("../" + path, import.meta.url), "utf8");
const initial = JSON.parse(await source("src/data/portfolio.json"));
const owner = "00502101-3521-4890-9be4-a7cd7bd73431",
  other = "00502101-3521-4890-9be4-a7cd7bd73432";

test("portfolio validation handles empty lists, partial drafts, dates, URLs and keycaps", () => {
  assert.deepEqual(readPublished(initial), initial);
  assert.deepEqual(readPublished({ experience: [], skills: [] }), {
    experience: [],
    skills: [],
  });
  const d = { ...blank("skills"), name: "Salesforce Flow" };
  assert.equal(validate("skills", d, false).name, d.name);
  assert.throws(() => validate("skills", d, true), /key label/);
  assert.throws(
    () => validate("skills", { ...initial.skills[1], color: "red" }, true),
    /icon/,
  );
  for (const value of [
    { href: "javascript:alert(1)" },
    { logo: "../private" },
    { end: "2021-12" },
    { end: "2027-13" },
    { responsibilities: ["x".repeat(241)] },
  ])
    assert.throws(() =>
      validate("experience", { ...initial.experience[0], ...value }, true),
    );
});

test("install alongside blog, owner isolation, drafts, ordering, rollback, archival and reruns", async (t) => {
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
    grant all on storage.objects to authenticated,anon;`);
  const migration = await source("supabase/portfolio.sql");
  await db.exec(await source("supabase/blog.sql"));
  await db.exec(`insert into private.blog_owners values ('${owner}');`);
  const rows = async (q, params = []) => (await db.query(q, params)).rows;
  const role = (uid) =>
    db.exec(
      `reset role;set app.uid='${uid || ""}';set role ${uid ? "authenticated" : "anon"};`,
    );
  const live = async () =>
    (await rows("select published_portfolio() as p"))[0].p;
  const blog = () => rows("select * from blog_posts");
  const blogBefore = await blog();
  await db.exec(migration);
  await db.exec(migration);
  await role();
  assert.deepEqual(await live(), initial);
  await assert.rejects(
    rows("select * from portfolio_entries"),
    /permission denied/,
  );
  const id = "b58eb498-e088-4e10-bad6-203b250116cd";
  const save = (rev, op, data = null, area = "skills", entry = id) =>
    rows("select save_portfolio_entry($1,$2,$3,$4,$5)", [
      entry,
      area,
      rev,
      op,
      data && JSON.stringify(data),
    ]);
  const order = (before, after) =>
    rows("select order_portfolio_entries('skills',$1,$2)", [before, after]);
  const changed = { ...initial.skills[0], name: "Git" };
  await assert.rejects(save(0, "publish", changed), /permission denied/);
  await role(other);
  assert.deepEqual(await rows("select * from portfolio_entries"), []);
  await assert.rejects(save(0, "publish", changed), /not_authorized/);
  await assert.rejects(order([], []), /not_authorized/);
  await assert.rejects(
    rows("insert into storage.objects values ('portfolio-logos','oops')"),
    /row-level security/,
  );
  await role(owner);
  await rows("insert into storage.objects values ('portfolio-logos','ok')");
  await assert.rejects(
    rows("update portfolio_entries set archived=true"),
    /permission denied/,
  );
  await save(0, "draft", changed);
  assert.deepEqual(await live(), initial);
  await save(1, "publish", changed);
  await save(2, "draft", { ...changed, name: "secret" });
  await assert.rejects(save(2, "publish", changed), /revision_conflict/);
  const [item] = await rows("select * from portfolio_entries where id=$1", [
    id,
  ]);
  assert.deepEqual(item.history[0].content, changed);
  const ids = (
    await rows(
      "select id from portfolio_entries where section='skills' order by position",
    )
  ).map((r) => r.id);
  const moved = [id, ...ids.slice(0, -1)];
  await assert.rejects(order(ids, [id, ...ids.slice(1)]), /revision_conflict/);
  await order(ids, moved);
  await assert.rejects(order(ids, moved), /revision_conflict/);
  await role();
  assert.deepEqual((await live()).skills, [changed, ...initial.skills]);
  await role(owner);
  await save(3, "draft", item.history[0].content);
  await save(4, "unpublish");
  assert.deepEqual(await live(), initial);
  await save(5, "publish", changed);
  await save(6, "archive");
  assert.deepEqual(await live(), initial);
  await save(7, "restore");
  assert.deepEqual(await live(), initial);
  await assert.rejects(save(8, "delete"), /invalid_state/);
  await save(8, "archive");
  await save(9, "delete");
  const [job] = await rows(
    "select * from portfolio_entries where section='experience'",
  );
  await save(1, "archive", null, "experience", job.id);
  await save(2, "delete", null, "experience", job.id);
  await db.exec("reset role");
  await db.exec(migration);
  assert.equal((await live()).experience.length, 0);
  assert.deepEqual(await blog(), blogBefore);
});
