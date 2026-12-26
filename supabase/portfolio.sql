-- Portfolio Studio. Run this entire file once in the blog project's SQL Editor.
-- Reruns preserve edits, ordering, archived entries and intentional deletions.
begin;

do $setup$
begin
  if to_regprocedure('public.is_blog_owner()') is null then
    raise exception 'Install the original blog and owner access first.';
  end if;
  if to_regclass('public.portfolio_entries') is null then
    create table public.portfolio_entries (
      id uuid primary key default gen_random_uuid(),
      section text not null check (section in ('experience','skills')),
      position integer not null,
      revision integer not null default 1,
      edited_at timestamptz not null default now(),
      draft jsonb not null check (jsonb_typeof(draft) = 'object' and octet_length(draft::text) <= 65536),
      published jsonb,
      archived boolean not null default false,
      history jsonb[] not null default '{}',
      check (not archived or published is null)
    );

    -- Snapshot of the original homepage. Seed only on first creation.
    insert into public.portfolio_entries (section, position, draft, published)
    select name, ordinal, item, item
    from jsonb_each($seed${
  "experience": [
    {
      "company": "Jade Global",
      "href": "https://www.jadeglobal.com/",
      "location": "Onsite",
      "title": "Associate Software Developer",
      "start": "2025-08",
      "end": "",
      "kind": "",
      "logo": "",
      "description": "I work with teams across the business to translate their processes into Salesforce screens and automation.",
      "technologies": [
        "Salesforce",
        "LWC",
        "Apex"
      ],
      "responsibilities": [],
      "achievements": [],
      "resume": "Working as a Salesforce Developer at Jade Global, I specialize in building and customizing Salesforce applications using Lightning Web Components (LWC) and Apex. My role involves collaborating with cross-functional teams to design and implement scalable solutions that enhance business processes and improve user experiences. I am passionate about leveraging my technical skills to deliver high-quality software that meets client needs and drives organizational success."
    }
  ],
  "skills": [
    {
      "name": "Apex",
      "category": "Salesforce",
      "description": "A trigger can receive 200 records at once. Collecting the IDs first turns 200 separate queries into one.",
      "icon": "Apex",
      "color": "orange",
      "label": ""
    },
    {
      "name": "LWC",
      "category": "Salesforce",
      "description": "A Lightning Web Component can validate an entry as you type, before it reaches the server.",
      "icon": "LWC",
      "color": "orange",
      "label": ""
    },
    {
      "name": "React",
      "category": "Interface",
      "description": "The monitor’s power button and its on-screen controls stay in sync through React state.",
      "icon": "React",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "Next.js",
      "category": "Web framework",
      "description": "This portfolio uses Next.js to render each blog post at its own URL when it’s published.",
      "icon": "Next.js",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "TypeScript",
      "category": "Language",
      "description": "The blog editor uses typed drafts to catch missing fields during development.",
      "icon": "TypeScript",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "Node.js",
      "category": "Runtime",
      "description": "I can run the cable simulation without a browser and test how quickly it settles.",
      "icon": "Node.js",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "Postgres",
      "category": "Database",
      "description": "The blog keeps drafts separate from public posts. A database policy releases scheduled posts on time.",
      "icon": "Postgres",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "Docker",
      "category": "Infrastructure",
      "description": "A container bundles an app with its runtime so the same build can run on different machines.",
      "icon": "Docker",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "Java",
      "category": "Language",
      "description": "An interface lets two classes handle the same request in different ways.",
      "icon": "Java",
      "color": "ivory",
      "label": ""
    },
    {
      "name": "C++",
      "category": "Language",
      "description": "A vector keeps its elements together in memory, which helps when scanning a large collection.",
      "icon": "C++",
      "color": "ivory",
      "label": ""
    }
  ]
}$seed$::jsonb) as groups(name, items)
    cross join lateral jsonb_array_elements(items) with ordinality as entries(item, ordinal);
  end if;
end
$setup$;

alter table public.portfolio_entries enable row level security;
revoke all on public.portfolio_entries from public, anon, authenticated;
grant select on public.portfolio_entries to authenticated;
drop policy if exists "Portfolio owners read drafts" on public.portfolio_entries;
create policy "Portfolio owners read drafts" on public.portfolio_entries
  for select to authenticated using ((select public.is_blog_owner()));

-- No access to draft columns, previous versions or even unpublished row counts.
create or replace function public.published_portfolio() returns jsonb
language sql stable security definer set search_path = '' as $read$
  select jsonb_build_object(
    'experience', coalesce(jsonb_agg(published order by position,id)
      filter (where section = 'experience'), '[]'::jsonb),
    'skills', coalesce(jsonb_agg(published order by position,id)
      filter (where section = 'skills'), '[]'::jsonb)
  ) from public.portfolio_entries where published is not null and not archived;
$read$;
revoke all on function public.published_portfolio() from public;
grant execute on function public.published_portfolio() to anon, authenticated;

-- Serialize order changes and inserts per section. Old editor tabs cannot overwrite edits.
create or replace function public.save_portfolio_entry(
  entry_id uuid, area text, expected_revision integer, operation text, document jsonb
) returns void language plpgsql security definer set search_path = '' as $save$
declare
  current_entry public.portfolio_entries%rowtype;
  saving boolean := operation in ('draft','publish');
begin
  if public.is_blog_owner() is not true then raise exception 'not_authorized'; end if;
  if area is null or area not in ('skills','experience') or operation is null
    or operation not in ('draft','publish','unpublish','archive','restore','delete')
    or (saving and jsonb_typeof(document) is distinct from 'object') then
    raise exception 'invalid_entry';
  end if;
  perform pg_advisory_xact_lock(13102, hashtext(area));
  select * into current_entry from public.portfolio_entries
    where id = entry_id and section = area for update;
  if not found then
    if expected_revision is distinct from 0 or not saving then raise exception 'revision_conflict'; end if;
    insert into public.portfolio_entries (id,section,position,draft,published)
    select entry_id,area,coalesce(max(position),0)+1,document,
      case when operation = 'publish' then document end
    from public.portfolio_entries where section = area;
    return;
  end if;
  if current_entry.revision is distinct from expected_revision then raise exception 'revision_conflict'; end if;
  if current_entry.archived <> (operation in ('restore','delete')) then raise exception 'invalid_state'; end if;
  if operation = 'delete' then
    delete from public.portfolio_entries where id = entry_id;
    return;
  end if;

  update public.portfolio_entries set
    history = case when saving and draft is distinct from document then
      array_prepend(jsonb_build_object('content',draft,'saved',edited_at,'revision',revision),history[1:14])
      else history end,
    draft = case when saving then document else draft end,
    published = case when operation = 'publish' then document
                     when operation = 'draft' then published else null end,
    archived = operation = 'archive',
    position = case when operation = 'restore' then
      (select coalesce(max(e.position),0)+1 from public.portfolio_entries e where e.section=area)
      else position end,
    revision = revision + 1, edited_at = now()
  where id = entry_id;
end
$save$;
revoke all on function public.save_portfolio_entry(uuid,text,integer,text,jsonb) from public,anon;
grant execute on function public.save_portfolio_entry(uuid,text,integer,text,jsonb) to authenticated;

create or replace function public.order_portfolio_entries(area text, old_order uuid[], new_order uuid[])
returns void language plpgsql security definer set search_path = '' as $order$
declare
  ids uuid[];
begin
  if public.is_blog_owner() is not true then raise exception 'not_authorized'; end if;
  perform pg_advisory_xact_lock(13102, hashtext(area));
  select array_agg(id order by position,id) into ids from public.portfolio_entries
    where section = area and not archived;
  if ids is null or old_order is distinct from ids or cardinality(new_order) is distinct from cardinality(ids)
     or not (new_order @> ids) then raise exception 'revision_conflict'; end if;
  update public.portfolio_entries set position = array_position(new_order,id)
    where section = area and not archived;
end
$order$;
revoke all on function public.order_portfolio_entries(text,uuid[],uuid[]) from public,anon;
grant execute on function public.order_portfolio_entries(text,uuid[],uuid[]) to authenticated;

-- Logos are public assets. They never appear in the blog's media library.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-logos','portfolio-logos',true,1048576,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
drop policy if exists "Portfolio logo uploads" on storage.objects;
create policy "Portfolio logo uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-logos' and (select public.is_blog_owner()));

notify pgrst, 'reload schema';
commit;
