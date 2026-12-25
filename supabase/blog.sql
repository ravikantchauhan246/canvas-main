-- Run once in the Supabase SQL Editor. Safe to rerun without overwriting posts.
begin;

create schema if not exists private;
create table if not exists private.blog_owners (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on private.blog_owners from public, anon, authenticated;

create or replace function public.is_blog_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.blog_owners where user_id = auth.uid())
$$;
revoke all on function public.is_blog_owner() from public, anon;
grant execute on function public.is_blog_owner() to authenticated;

-- Never give a public reader access to a working copy, even on a live article.
create table if not exists public.blog_drafts (
  id uuid primary key,
  revision integer not null default 1,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  edited_at timestamptz not null default now()
);
create table if not exists public.blog_posts (
  id uuid primary key references public.blog_drafts(id) on delete cascade,
  revision integer not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  published_at timestamptz not null,
  content jsonb not null check (jsonb_typeof(content) = 'object' and length(content->>'title') > 0)
);
create index if not exists blog_posts_date on public.blog_posts(published_at desc);
create table if not exists public.blog_metrics (
  id uuid primary key references public.blog_drafts(id) on delete cascade,
  views bigint not null default 0,
  finishes bigint not null default 0
);

alter table public.blog_drafts enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_metrics enable row level security;
revoke all on public.blog_drafts, public.blog_posts, public.blog_metrics from public, anon, authenticated;
grant select on public.blog_posts to anon;
grant select,insert,update,delete on public.blog_posts, public.blog_drafts to authenticated;
grant select on public.blog_metrics to authenticated;

drop policy if exists "Blog drafts owner" on public.blog_drafts;
create policy "Blog drafts owner" on public.blog_drafts for all to authenticated
  using ((select public.is_blog_owner())) with check ((select public.is_blog_owner()));
drop policy if exists "Blog posts owner" on public.blog_posts;
create policy "Blog posts owner" on public.blog_posts for all to authenticated
  using ((select public.is_blog_owner())) with check ((select public.is_blog_owner()));
drop policy if exists "Blog readers" on public.blog_posts;
create policy "Blog readers" on public.blog_posts for select to anon, authenticated
  using (published_at <= now());
drop policy if exists "Blog metrics owner" on public.blog_metrics;
create policy "Blog metrics owner" on public.blog_metrics for select to authenticated
  using ((select public.is_blog_owner()));

-- A stale tab cannot overwrite a newer revision. Publishing both copies is atomic.
create or replace function public.save_blog_article(
  article_id uuid, expected_revision integer, document jsonb, operation text, publish_time timestamptz
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  new_revision integer := expected_revision + 1;
  release_at timestamptz;
begin
  if not public.is_blog_owner() then raise insufficient_privilege; end if;
  if expected_revision = 0 then
    insert into public.blog_drafts(id, content) values (article_id, document);
  else
    update public.blog_drafts
       set content = document, revision = new_revision, edited_at = now()
     where id = article_id and revision = expected_revision;
    if not found then raise exception 'revision_conflict'; end if;
  end if;
  if operation = 'draft' then return; end if;
  if operation = 'unpublish' then
    delete from public.blog_posts where id = article_id;
    return;
  elsif operation = 'schedule' and publish_time > now() then
    release_at := publish_time;
  elsif operation = 'publish' then
    select published_at into release_at from public.blog_posts
      where id = article_id and published_at <= now();
    release_at := coalesce(release_at, now());
  else
    raise exception 'invalid_publish_time';
  end if;
  insert into public.blog_posts(id, revision, slug, published_at, content)
    values (article_id, new_revision, document->>'slug', release_at, document)
    on conflict (id) do update set revision = excluded.revision, slug = excluded.slug,
      published_at = excluded.published_at, content = excluded.content;
end;
$$;
revoke all on function public.save_blog_article(uuid,integer,jsonb,text,timestamptz) from public,anon;
grant execute on function public.save_blog_article(uuid,integer,jsonb,text,timestamptz) to authenticated;

-- Aggregate counters only. This endpoint never accepts or returns arbitrary totals.
create or replace function public.blog_read_event(article_slug text, finished boolean)
returns void language sql security definer set search_path = '' as $$
  insert into public.blog_metrics as m(id,views,finishes)
    select id,case when finished then 0 else 1 end,0 from public.blog_posts
    where slug = article_slug and published_at <= now()
    on conflict(id) do update set
      views = m.views + case when finished then 0 else 1 end,
      finishes = least(m.views, m.finishes + case when finished then 1 else 0 end);
$$;
revoke all on function public.blog_read_event(text,boolean) from public;
grant execute on function public.blog_read_event(text,boolean) to anon;

-- Only public assets belong here. Draft text and unpublished URLs stay in blog_drafts.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('blog-media','blog-media',true,3145728,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do nothing;
drop policy if exists "Blog media owner" on storage.objects;
create policy "Blog media owner" on storage.objects for all to authenticated
  using (bucket_id = 'blog-media' and (select public.is_blog_owner()))
  with check (bucket_id = 'blog-media' and (select public.is_blog_owner()));

-- Import the existing Markdown post, including its code block and table, exactly once.
with original as (
  insert into public.blog_drafts(id,edited_at,content)
  values ('cb1bf030-22c4-4385-bf5d-98a4e7fbc003','2024-06-18T00:00:00Z',
    jsonb_build_object('title','Hello World','slug','hello-world',
      'summary','My first post on my new blog.','seoTitle','','seoDescription','',
      'cover','','alt','','tags','[]'::jsonb,'body',
      $html$<p>Hi there!</p><pre><code class="language-jsx">console.log("Hello World");</code></pre><table><tbody><tr><th><p>Header 1</p></th><th><p>Header 2</p></th></tr><tr><td><p>Cell 1</p></td><td><p>Cell 2</p></td></tr><tr><td><p>Cell 3</p></td><td><p>Cell 4</p></td></tr></tbody></table>$html$))
  on conflict(id) do nothing returning *
)
insert into public.blog_posts(id,revision,slug,published_at,content)
select id,revision,content->>'slug',edited_at,content from original;
commit;
