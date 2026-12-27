-- Derived data, content safety, permissions and the publishing operations.
-- Error codes: PT404 missing, PT409 conflict, PT422 not allowed (PostgREST
-- turns these into the matching HTTP status), 42501 not permitted.

create function is_staff() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from staff where user_id = auth.uid())
$$;

create function require_staff() returns void
language plpgsql stable set search_path = public, pg_temp as $$
begin
  if not is_staff() then
    raise exception 'Editorial access required' using errcode = '42501';
  end if;
end $$;

create function audit(event text, object_type text, object_id uuid, details jsonb default '{}')
returns void language sql security definer set search_path = public, pg_temp as $$
  insert into audit_events (actor, event, object_type, object_id, details)
  values (auth.uid(), event, object_type, object_id, details)
$$;

-- A second line of defence behind the application's full validation: only known
-- node types, safe link targets and well-formed media references are stored.
create function body_is_safe(body jsonb) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select body ->> 'type' = 'doc'
    and not exists (
      select 1 from jsonb_path_query(body, 'strict $.**.type') as t(v)
      where t.v #>> '{}' not in (
        'doc', 'paragraph', 'heading', 'bulletList', 'orderedList', 'listItem',
        'taskList', 'taskItem', 'blockquote', 'callout', 'codeBlock',
        'horizontalRule', 'image', 'video', 'gallery', 'table', 'tableRow',
        'tableHeader', 'tableCell', 'linkCard', 'hardBreak', 'text',
        'bold', 'italic', 'strike', 'code', 'link'))
    and not exists (
      select 1 from (
        select * from jsonb_path_query(body, 'strict $.** ? (exists(@.href)).href')
        union all
        select * from jsonb_path_query(body, 'strict $.** ? (exists(@.src)).src')
      ) as u(v)
      where jsonb_typeof(u.v) <> 'null'
        and (jsonb_typeof(u.v) <> 'string'
          or u.v #>> '{}' !~* '^(https?://|mailto:|#|/([^/\\]|$))'))
    and not exists (
      select 1 from (
        select * from jsonb_path_query(body, 'strict $.** ? (exists(@.mediaId)).mediaId')
        union all
        select * from jsonb_path_query(body, 'strict $.** ? (exists(@.posterId)).posterId')
        union all
        select * from jsonb_path_query(body, 'strict $.** ? (exists(@.captionsId)).captionsId')
      ) as m(v)
      where jsonb_typeof(m.v) <> 'null'
        and m.v #>> '{}' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
$$;

create function body_media_ids(body jsonb) returns setof uuid
language sql immutable set search_path = public, pg_temp as $$
  select (v #>> '{}')::uuid from (
    select * from jsonb_path_query(body, 'strict $.** ? (exists(@.mediaId)).mediaId')
    union all
    select * from jsonb_path_query(body, 'strict $.** ? (exists(@.posterId)).posterId')
    union all
    select * from jsonb_path_query(body, 'strict $.** ? (exists(@.captionsId)).captionsId')
  ) as m(v)
  where jsonb_typeof(v) = 'string'
$$;

create function derive_revision_text() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  select coalesce(string_agg(v #>> '{}', ' '), '') into new.search_text from (
    select * from jsonb_path_query(new.body, 'strict $.** ? (@.type == "text").text')
    union all
    select * from jsonb_path_query(new.body, 'strict $.** ? (exists(@.caption)).caption')
  ) as words(v);
  new.reading_minutes := greatest(1, ceil(
    coalesce(array_length(regexp_split_to_array(nullif(trim(new.search_text), ''), '\s+'), 1), 0) / 200.0));
  return new;
end $$;
create trigger derive_text before insert or update of body on article_revisions
  for each row execute function derive_revision_text();

create function sync_revision_media() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from revision_media where revision_id = new.id;
  insert into revision_media (revision_id, media_id)
  select distinct new.id, m from (
    select body_media_ids(new.body) as m
    union all select new.featured_media_id
    union all select new.featured_poster_id
    union all select new.featured_captions_id
    union all select new.social_media_id
  ) refs where m is not null;
  return null;
end $$;
create trigger sync_media after insert or update of body, featured_media_id, featured_poster_id,
  featured_captions_id, social_media_id
  on article_revisions for each row execute function sync_revision_media();

create function audit_media_delete() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform audit('media deleted', 'media', old.id, jsonb_build_object('key', old.object_key));
  return old;
end $$;
create trigger audit_delete after delete on media_assets
  for each row execute function audit_media_delete();

---------------------------------------------------------------------- Editing

create function lock_article(p_article uuid, p_expected_version int) returns articles
language plpgsql set search_path = public, pg_temp as $$
declare a articles;
begin
  perform require_staff();
  select * into a from articles where id = p_article for update;
  if not found then
    raise exception 'Article not found' using errcode = 'PT404';
  end if;
  if a.lock_version is distinct from p_expected_version then
    raise exception 'This article changed since you opened it' using errcode = 'PT409';
  end if;
  return a;
end $$;

create function touch_article(p_article uuid) returns int
language sql set search_path = public, pg_temp as $$
  update articles set lock_version = lock_version + 1, updated_at = now()
  where id = p_article returning lock_version
$$;

-- Copies a revision into a new working draft of the same or another article.
create function copy_revision(p_source uuid, p_article uuid) returns uuid
language plpgsql set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  insert into article_revisions (article_id, number, author_id, title, slug, subtitle,
    excerpt, body, schema_version, category_id, featured_media_id, featured_poster_id, featured_captions_id,
    featured_alt, featured_transcript, social_media_id,
    seo_title, seo_description, related_article_ids)
  select p_article,
    coalesce((select max(number) from article_revisions where article_id = p_article), 0) + 1,
    author_id, title, case when article_id = p_article then slug end, subtitle,
    excerpt, body, schema_version, category_id, featured_media_id, featured_poster_id, featured_captions_id,
    featured_alt, featured_transcript, social_media_id,
    seo_title, seo_description, related_article_ids
  from article_revisions where id = p_source
  returning id into v_id;
  insert into revision_tags (revision_id, tag_id)
  select v_id, tag_id from revision_tags where revision_id = p_source;
  update articles set working_revision_id = v_id where id = p_article;
  return v_id;
end $$;

create function create_article(p_title text, p_author uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_article uuid; v_revision uuid;
begin
  perform require_staff();
  insert into articles default values returning id into v_article;
  insert into article_revisions (article_id, number, author_id, title)
  values (v_article, 1, p_author, p_title) returning id into v_revision;
  update articles set working_revision_id = v_revision where id = v_article;
  perform audit('created', 'article', v_article);
  return v_article;
end $$;

-- Saves the working draft. Only the keys present in p_changes are changed.
create function save_revision(p_article uuid, p_expected_version int, p_changes jsonb)
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare a articles; r article_revisions; c jsonb := p_changes; v_copy uuid;
begin
  a := lock_article(p_article, p_expected_version);
  if c ? 'body' and not coalesce(body_is_safe(c -> 'body'), false) then
    raise exception 'The content has an unknown block or an unsafe link' using errcode = 'PT422';
  end if;
  select * into r from article_revisions where id = a.working_revision_id;
  if r.published_at is not null then
    -- Copy first: a volatile call inside WHERE would run once for every row.
    v_copy := copy_revision(r.id, p_article);
    select * into r from article_revisions where id = v_copy;
  end if;
  update article_revisions set
    title = case when c ? 'title' then c ->> 'title' else title end,
    slug = case when c ? 'slug' then c ->> 'slug' else slug end,
    subtitle = case when c ? 'subtitle' then c ->> 'subtitle' else subtitle end,
    excerpt = case when c ? 'excerpt' then coalesce(c ->> 'excerpt', '') else excerpt end,
    body = case when c ? 'body' then c -> 'body' else body end,
    author_id = case when c ? 'author_id' then (c ->> 'author_id')::uuid else author_id end,
    category_id = case when c ? 'category_id' then (c ->> 'category_id')::uuid else category_id end,
    featured_media_id = case when c ? 'featured_media_id' then (c ->> 'featured_media_id')::uuid else featured_media_id end,
    featured_poster_id = case when c ? 'featured_poster_id' then (c ->> 'featured_poster_id')::uuid else featured_poster_id end,
    featured_captions_id = case when c ? 'featured_captions_id' then (c ->> 'featured_captions_id')::uuid else featured_captions_id end,
    featured_alt = case when c ? 'featured_alt' then c ->> 'featured_alt' else featured_alt end,
    featured_transcript = case when c ? 'featured_transcript' then c ->> 'featured_transcript' else featured_transcript end,
    social_media_id = case when c ? 'social_media_id' then (c ->> 'social_media_id')::uuid else social_media_id end,
    seo_title = case when c ? 'seo_title' then c ->> 'seo_title' else seo_title end,
    seo_description = case when c ? 'seo_description' then c ->> 'seo_description' else seo_description end,
    related_article_ids = case when c ? 'related_article_ids'
      then array(select jsonb_array_elements_text(c -> 'related_article_ids')::uuid)
      else related_article_ids end,
    updated_at = now()
  where id = r.id;
  if c ? 'tag_ids' then
    delete from revision_tags where revision_id = r.id;
    insert into revision_tags (revision_id, tag_id)
    select distinct r.id, t::uuid from jsonb_array_elements_text(c -> 'tag_ids') t;
  end if;
  return touch_article(p_article);
end $$;

create function restore_revision(p_article uuid, p_revision uuid, p_expected_version int)
returns int language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform lock_article(p_article, p_expected_version);
  if not exists (select 1 from article_revisions where id = p_revision and article_id = p_article) then
    raise exception 'Revision not found' using errcode = 'PT404';
  end if;
  perform copy_revision(p_revision, p_article);
  perform audit('revision restored', 'article', p_article);
  return touch_article(p_article);
end $$;

create function duplicate_article(p_article uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_new uuid;
begin
  perform require_staff();
  insert into articles default values returning id into v_new;
  perform copy_revision(working_revision_id, v_new) from articles where id = p_article;
  if not found then
    raise exception 'Article not found' using errcode = 'PT404';
  end if;
  perform audit('duplicated', 'article', v_new, jsonb_build_object('from', p_article));
  return v_new;
end $$;

------------------------------------------------------------------- Publishing

-- Publishes or schedules the working draft. p_publish_at schedules a first
-- publication; leave it null to publish now or to update a live article.
create function publish_article(p_article uuid, p_expected_version int, p_publish_at timestamptz default null)
returns int language plpgsql security definer set search_path = public, pg_temp as $$
declare a articles; r article_revisions; v_live boolean; v_at timestamptz;
begin
  a := lock_article(p_article, p_expected_version);
  select * into r from article_revisions where id = a.working_revision_id;
  v_live := a.publish_at is not null and a.publish_at <= now();

  if a.status = 'archived' then
    raise exception 'Restore the article from the archive first' using errcode = 'PT422';
  end if;
  if length(trim(r.title)) = 0 or r.slug is null
    or jsonb_array_length(coalesce(r.body -> 'content', '[]')) = 0 then
    raise exception 'A title, address and content are required' using errcode = 'PT422';
  end if;
  if not exists (select 1 from authors where id = r.author_id and active) then
    raise exception 'Choose an active author' using errcode = 'PT422';
  end if;
  if exists (select 1 from revision_media rm join media_assets m on m.id = rm.media_id
             where rm.revision_id = r.id and m.public_at is null) then
    raise exception 'Some media has not been uploaded and published' using errcode = 'PT422';
  end if;
  if p_publish_at is not null and v_live then
    raise exception 'Only a first publication can be scheduled' using errcode = 'PT422';
  end if;
  if p_publish_at <= now() then
    raise exception 'The scheduled time must be in the future' using errcode = 'PT422';
  end if;
  if exists (select 1 from articles where slug = r.slug and id <> p_article)
    or exists (select 1 from article_slug_redirects where from_slug = r.slug and article_id <> p_article) then
    raise exception 'Another article already uses this address' using errcode = 'PT409';
  end if;

  v_at := case when v_live then a.publish_at else coalesce(p_publish_at, now()) end;
  delete from article_slug_redirects where from_slug = r.slug;
  if v_live and a.slug is distinct from r.slug then
    insert into article_slug_redirects (from_slug, article_id) values (a.slug, p_article)
    on conflict (from_slug) do nothing;
  end if;
  update article_revisions set published_at = coalesce(published_at, now()) where id = r.id;
  update articles set status = 'published', published_revision_id = r.id, slug = r.slug,
    publish_at = v_at where id = p_article;
  perform audit(case when v_at > now() then 'scheduled' else 'published' end,
    'article', p_article, jsonb_build_object('revision', r.number, 'publish_at', v_at));
  return touch_article(p_article);
end $$;

create function withdraw_article(p_article uuid, p_expected_version int, p_status text, p_event text)
returns int language plpgsql set search_path = public, pg_temp as $$
begin
  perform lock_article(p_article, p_expected_version);
  update articles set
    -- A schedule that never went live is cancelled, leaving no publication date.
    publish_at = case when publish_at <= now() then publish_at end,
    status = case
      when p_status = 'unpublished' and (publish_at is null or publish_at > now()) then 'draft'
      else p_status end
  where id = p_article;
  perform audit(p_event, 'article', p_article);
  return touch_article(p_article);
end $$;

create function unpublish_article(p_article uuid, p_expected_version int) returns int
language sql security definer set search_path = public, pg_temp as $$
  select withdraw_article(p_article, p_expected_version, 'unpublished', 'unpublished')
$$;

create function archive_article(p_article uuid, p_expected_version int) returns int
language sql security definer set search_path = public, pg_temp as $$
  select withdraw_article(p_article, p_expected_version, 'archived', 'archived')
$$;

create function unarchive_article(p_article uuid, p_expected_version int) returns int
language sql security definer set search_path = public, pg_temp as $$
  select withdraw_article(p_article, p_expected_version, 'unpublished', 'unarchived')
$$;

create function merge_category(p_from uuid, p_into uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform require_staff();
  if p_from = p_into then
    raise exception 'Choose a different category' using errcode = 'PT422';
  end if;
  update article_revisions set category_id = p_into where category_id = p_from;
  delete from categories where id = p_from;
  perform audit('category merged', 'category', p_into);
end $$;

create function merge_tag(p_from uuid, p_into uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform require_staff();
  if p_from = p_into then
    raise exception 'Choose a different tag' using errcode = 'PT422';
  end if;
  insert into revision_tags (revision_id, tag_id)
  select revision_id, p_into from revision_tags where tag_id = p_from
  on conflict do nothing;
  delete from revision_tags where tag_id = p_from;
  delete from tags where id = p_from;
  perform audit('tag merged', 'tag', p_into);
end $$;

-- Public copies that no published or scheduled article, author or setting needs.
create function orphaned_public_media() returns table (id uuid, object_key text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform require_staff();
  return query
  select m.id, m.object_key from media_assets m
  where m.public_at is not null
    and not exists (select 1 from revision_media rm
      join articles a on a.published_revision_id = rm.revision_id
      where rm.media_id = m.id and a.status = 'published')
    and not exists (select 1 from authors au where au.avatar_media_id = m.id)
    and not exists (select 1 from blog_settings s where s.default_social_media_id = m.id);
end $$;

----------------------------------------------------------------- Public reads

-- Live articles only, even for a signed-in editor.
create view public_articles with (security_invoker = true) as
  select a.id, a.slug, r.title, r.subtitle, r.excerpt, r.body, r.schema_version,
    r.author_id, r.category_id, r.featured_media_id, r.featured_poster_id,
    r.featured_captions_id, r.featured_alt, r.featured_transcript, r.social_media_id,
    r.seo_title, r.seo_description, r.reading_minutes, r.related_article_ids,
    r.id as revision_id, a.publish_at as published_at,
    case when r.published_at > a.publish_at then r.published_at end as updated_at
  from articles a
  join article_revisions r on r.id = a.published_revision_id
  where a.status = 'published' and a.publish_at <= now();

create function search_articles(
  p_query text default null, p_category text default null, p_tag text default null,
  p_limit int default 10, p_offset int default 0)
returns table (id uuid, slug text, title text, excerpt text, author_id uuid,
  category_id uuid, featured_media_id uuid, featured_poster_id uuid, featured_alt text,
  reading_minutes int,
  published_at timestamptz, updated_at timestamptz, total_count bigint)
language sql stable set search_path = public, pg_temp as $$
  with query as (
    select case when nullif(trim(left(p_query, 100)), '') is not null
      then websearch_to_tsquery('english', left(p_query, 100)) end as q
  )
  select p.id, p.slug, p.title, p.excerpt, p.author_id, p.category_id,
    p.featured_media_id, p.featured_poster_id, p.featured_alt, p.reading_minutes, p.published_at, p.updated_at,
    count(*) over ()
  from public_articles p
  join article_revisions r on r.id = p.revision_id
  cross join query
  where (query.q is null or r.search @@ query.q
      or exists (select 1 from revision_tags rt join tags t on t.id = rt.tag_id
                 where rt.revision_id = r.id and to_tsvector('english', t.name) @@ query.q))
    and (p_category is null or exists (
      select 1 from categories c where c.id = p.category_id and c.slug = p_category))
    and (p_tag is null or exists (
      select 1 from revision_tags rt join tags t on t.id = rt.tag_id
      where rt.revision_id = r.id and t.slug = p_tag))
  order by case when query.q is not null then ts_rank(r.search, query.q) end desc nulls last,
    p.published_at desc, p.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

-- Where an old address now leads.
create function resolve_slug(p_slug text) returns table (slug text)
language sql stable set search_path = public, pg_temp as $$
  select p.slug from article_slug_redirects d
  join public_articles p on p.id = d.article_id
  where d.from_slug = p_slug
$$;

-- The hand-picked articles first, then those sharing a category or tag.
create function related_articles(p_article uuid, p_limit int default 3)
returns setof public_articles language sql stable set search_path = public, pg_temp as $$
  select p.* from public_articles p
  join public_articles source on source.id = p_article
  cross join lateral (
    select array_position(source.related_article_ids, p.id) as picked,
      (p.category_id is not distinct from source.category_id and p.category_id is not null)::int
      + (select count(*) from revision_tags x join revision_tags y on y.tag_id = x.tag_id
         where x.revision_id = p.revision_id and y.revision_id = source.revision_id)::int as shared
  ) score
  where p.id <> p_article and (score.picked is not null or score.shared > 0)
  order by score.picked nulls last, score.shared desc, p.published_at desc
  limit least(greatest(p_limit, 1), 12)
$$;

-- The chosen article if it is live, otherwise the latest.
create function featured_article_id() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select a.id from articles a, blog_settings s
  where a.status = 'published' and a.publish_at <= now()
  order by (a.id is not distinct from s.featured_article_id) desc, a.publish_at desc
  limit 1
$$;

create function is_site_media(p_media uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from blog_settings where default_social_media_id = p_media)
$$;

create function ping() returns timestamptz
language sql stable as $$ select now() $$;

------------------------------------------------------------------ Permissions

alter table media_assets enable row level security;
alter table authors enable row level security;
alter table categories enable row level security;
alter table tags enable row level security;
alter table articles enable row level security;
alter table article_revisions enable row level security;
alter table revision_tags enable row level security;
alter table revision_media enable row level security;
alter table article_slug_redirects enable row level security;
alter table blog_settings enable row level security;
alter table audit_events enable row level security;
alter table staff enable row level security;

-- Start from nothing, then grant what each role needs.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

grant select (id, slug, status, publish_at, published_revision_id) on articles to anon;
grant select (id, article_id, author_id, title, subtitle, excerpt, body, schema_version,
  category_id, featured_media_id, featured_poster_id, featured_captions_id, featured_alt,
  featured_transcript, social_media_id, seo_title, seo_description,
  related_article_ids, reading_minutes, published_at, search) on article_revisions to anon;
grant select (id, object_key, kind, mime_type, width, height, duration_seconds) on media_assets to anon;
grant select on authors, categories, tags, revision_tags, revision_media,
  article_slug_redirects, public_articles to anon;

grant select on articles, article_revisions, media_assets, authors, categories, tags,
  revision_tags, revision_media, article_slug_redirects, blog_settings, audit_events,
  public_articles to authenticated;
grant insert, update, delete on authors, categories, tags, media_assets to authenticated;
grant update on blog_settings to authenticated;

grant execute on function search_articles, resolve_slug, related_articles,
  featured_article_id, is_site_media, ping, is_staff to anon, authenticated;
grant execute on function create_article, save_revision, restore_revision,
  duplicate_article, publish_article, unpublish_article, archive_article,
  unarchive_article, merge_category, merge_tag, orphaned_public_media to authenticated;

-- Visitors (signed in or not) see only what a live article uses.
create policy live on articles for select to anon, authenticated
  using (status = 'published' and publish_at <= now());
create policy live on article_revisions for select to anon, authenticated
  using (exists (select 1 from articles a where a.published_revision_id = article_revisions.id
    and a.status = 'published' and a.publish_at <= now()));
create policy live on revision_tags for select to anon, authenticated
  using (exists (select 1 from article_revisions r where r.id = revision_id));
create policy live on revision_media for select to anon, authenticated
  using (exists (select 1 from article_revisions r where r.id = revision_id));
create policy live on authors for select to anon, authenticated
  using (exists (select 1 from article_revisions r where r.author_id = authors.id));
create policy live on categories for select to anon, authenticated
  using (exists (select 1 from article_revisions r where r.category_id = categories.id));
create policy live on tags for select to anon, authenticated
  using (exists (select 1 from revision_tags rt where rt.tag_id = tags.id));
create policy live on media_assets for select to anon, authenticated
  using (
    exists (select 1 from revision_media rm where rm.media_id = media_assets.id)
    or exists (select 1 from authors au where au.avatar_media_id = media_assets.id)
    or is_site_media(id));
create policy live on article_slug_redirects for select to anon, authenticated
  using (exists (select 1 from articles a where a.id = article_id
    and a.status = 'published' and a.publish_at <= now()));

-- Editors read everything. Articles change only through the functions above.
create policy editor on articles for select to authenticated using (is_staff());
create policy editor on article_revisions for select to authenticated using (is_staff());
create policy editor on revision_tags for select to authenticated using (is_staff());
create policy editor on revision_media for select to authenticated using (is_staff());
create policy editor on article_slug_redirects for select to authenticated using (is_staff());
create policy editor on audit_events for select to authenticated using (is_staff());
create policy editor on blog_settings for all to authenticated using (is_staff()) with check (is_staff());
create policy editor on authors for all to authenticated using (is_staff()) with check (is_staff());
create policy editor on categories for all to authenticated using (is_staff()) with check (is_staff());
create policy editor on tags for all to authenticated using (is_staff()) with check (is_staff());
create policy editor on media_assets for all to authenticated using (is_staff()) with check (is_staff());

------------------------------------------------------------------------ Audit

create function audit_delete() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform audit('deleted', tg_table_name, old.id, jsonb_build_object('slug', old.slug));
  return old;
end $$;
revoke execute on function audit_delete() from public;
create trigger audit_delete after delete on authors for each row execute function audit_delete();
create trigger audit_delete after delete on categories for each row execute function audit_delete();
create trigger audit_delete after delete on tags for each row execute function audit_delete();
