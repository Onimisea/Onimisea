-- Publication isolation, permissions and lifecycle, tested at the database.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'owner@example.test'),
  ('00000000-0000-0000-0000-000000000002', 'stranger@example.test');
insert into staff (user_id) values ('00000000-0000-0000-0000-000000000001');
insert into categories (id, name, slug) values
  ('00000000-0000-0000-0000-0000000000c1', 'Engineering', 'engineering'),
  ('00000000-0000-0000-0000-0000000000c2', 'Unused', 'unused');
insert into tags (id, name, slug) values
  ('00000000-0000-0000-0000-0000000000d1', 'Workers', 'workers');
insert into media_assets (id, object_key, kind, mime_type, byte_size, status) values
  ('00000000-0000-0000-0000-0000000000e1', 'e1.png', 'image', 'image/png', 10, 'ready');

create function pg_temp.as_user(id text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims',
           json_build_object('sub', id, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.as_owner() returns void language sql as $$
  select pg_temp.as_user('00000000-0000-0000-0000-000000000001') $$;
create function pg_temp.as_stranger() returns void language sql as $$
  select pg_temp.as_user('00000000-0000-0000-0000-000000000002') $$;
create function pg_temp.as_anon() returns void language sql as $$
  select set_config('role', 'anon', true),
         set_config('request.jwt.claims', '{"role":"anon"}', true)
$$;

create function pg_temp.body(t text) returns jsonb language sql as $$
  select jsonb_build_object('type', 'doc', 'content', jsonb_build_array(
    jsonb_build_object('type', 'paragraph', 'attrs', jsonb_build_object('id', 'p1'),
      'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', t)))))
$$;
create temp table ids (name text primary key, id uuid);
grant all on ids to anon, authenticated;
create function pg_temp.id(n text) returns uuid language sql as $$
  select id from ids where name = n $$;
create function pg_temp.v(n text) returns int language sql security definer as $$
  select lock_version from public.articles where id = (select id from ids where name = n) $$;

-- The single publisher ------------------------------------------------------
select hasnt_table('public', 'authors');
select pg_temp.as_anon();
select results_eq($$ select name, avatar_media_id from publisher() $$,
  $$ values ('Onimisea'::text, null::uuid) $$);
select throws_ok($$ update blog_settings set publisher_name = 'x' $$, '42501');
select pg_temp.as_owner();
select throws_ok($$ update blog_settings set publisher_name = ' ' $$, '23514');

-- Who may write ------------------------------------------------------------
select pg_temp.as_anon();
select throws_ok($$ select create_article('x') $$, '42501');
select throws_ok($$ insert into categories (name, slug) values ('x', 'x') $$, '42501');
select pg_temp.as_stranger();
select throws_ok($$ select create_article('x') $$, '42501');
select throws_ok($$ insert into categories (name, slug) values ('x', 'x') $$, '42501');
select throws_ok($$ insert into staff (user_id) values ('00000000-0000-0000-0000-000000000002') $$, '42501');

select pg_temp.as_owner();
insert into ids values ('a', create_article('First post'));
select throws_ok($$ insert into articles (id) values (gen_random_uuid()) $$, '42501');
select throws_ok($$ update article_revisions set title = 'x' $$, '42501');
select lives_ok($$ select save_revision(pg_temp.id('a'), 1, jsonb_build_object(
  'slug', 'first-post', 'excerpt', 'About zebras', 'body', pg_temp.body('Zebra crossing'),
  'category_id', '00000000-0000-0000-0000-0000000000c1',
  'tag_ids', jsonb_build_array('00000000-0000-0000-0000-0000000000d1'))) $$);
select throws_ok($$ select save_revision(pg_temp.id('a'), 1, '{"title":"stale"}') $$, 'PT409');

-- Drafts are private -------------------------------------------------------
select pg_temp.as_anon();
select is_empty('select id from public_articles');
select is_empty('select id from articles');
select is_empty('select id from article_revisions');
select is_empty('select id from categories');
select is_empty($$ select * from search_articles('zebra') $$);
select pg_temp.as_stranger();
select is_empty('select id from article_revisions');

-- Unsafe content is refused ------------------------------------------------
select pg_temp.as_owner();
select throws_ok($$ select save_revision(pg_temp.id('a'), pg_temp.v('a'),
  '{"body":{"type":"doc","content":[{"type":"script"}]}}') $$, 'PT422');
select throws_ok($$ select save_revision(pg_temp.id('a'), pg_temp.v('a'),
  '{"body":{"type":"doc","content":[{"type":"linkCard","attrs":{"href":"javascript:alert(1)"}}]}}') $$, 'PT422');
select throws_ok($$ select save_revision(pg_temp.id('a'), pg_temp.v('a'),
  '{"body":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"x","marks":[{"type":"link","attrs":{"href":"//evil.test"}}]}]}]}}') $$, 'PT422');

-- Scheduling ---------------------------------------------------------------
select throws_ok($$ select publish_article(pg_temp.id('a'), pg_temp.v('a'), now() - interval '1 day') $$, 'PT422');
select lives_ok($$ select publish_article(pg_temp.id('a'), pg_temp.v('a'), now() + interval '1 day') $$);
select pg_temp.as_anon();
select is_empty('select id from public_articles', 'scheduled article is hidden');
select is_empty('select id from article_revisions', 'scheduled revision is hidden');
select is_empty($$ select * from search_articles('zebra') $$);
select is_empty('select id from categories');
select pg_temp.as_owner();
select lives_ok($$ select unpublish_article(pg_temp.id('a'), pg_temp.v('a')) $$, 'schedule cancelled');
select is((select publish_at from articles where id = pg_temp.id('a')), null, 'cancelling clears the time');
select publish_article(pg_temp.id('a'), pg_temp.v('a'), now() + interval '1 day');
select publish_article(pg_temp.id('a'), pg_temp.v('a'), now() + interval '2 days');
select is((select publish_at from articles where id = pg_temp.id('a')), now() + interval '2 days',
  'a scheduled article can be rescheduled');
reset role;
update articles set publish_at = now() - interval '1 hour' where id = pg_temp.id('a');
select pg_temp.as_anon();
select results_eq('select slug, title from public_articles',
  $$ values ('first-post', 'First post') $$, 'appears once the time arrives');
select is((select count(*) from search_articles('zebra'))::int, 1);
select is((select count(*) from search_articles(null, 'engineering', 'workers'))::int, 1);
select is((select count(*) from search_articles(null, 'unused'))::int, 0);
select results_eq('select slug from categories', $$ values ('engineering') $$);
select throws_ok('select created_by from article_revisions', '42501');

-- Updating a live article --------------------------------------------------
select pg_temp.as_owner();
select save_revision(pg_temp.id('a'), pg_temp.v('a'), '{"title":"Second title","slug":"new-slug"}');
select pg_temp.as_anon();
select results_eq('select title from public_articles', $$ values ('First post') $$,
  'the approved version stays public');
select pg_temp.as_owner();
select results_eq(
  $$ select count(*)::int from article_revisions where article_id = pg_temp.id('a') $$,
  $$ values (2) $$, 'editing a live article adds exactly one working revision');
select throws_ok($$ select publish_article(pg_temp.id('a'), pg_temp.v('a'), now() + interval '1 day') $$,
  'PT422', null, 'a live article cannot be rescheduled');
select publish_article(pg_temp.id('a'), pg_temp.v('a'));
select pg_temp.as_anon();
select results_eq('select slug, title from public_articles',
  $$ values ('new-slug', 'Second title') $$);
select results_eq($$ select slug from resolve_slug('first-post') $$, $$ values ('new-slug') $$);

select pg_temp.as_owner();
insert into ids values ('b', create_article('Other'));
select save_revision(pg_temp.id('b'), 1, jsonb_build_object('slug', 'first-post', 'body', pg_temp.body('x')));
select throws_ok($$ select publish_article(pg_temp.id('b'), pg_temp.v('b')) $$, 'PT409',
  null, 'cannot take another article''s old address');

-- Media stays private until promoted ---------------------------------------
select save_revision(pg_temp.id('b'), pg_temp.v('b'),
  '{"slug":"other","featured_media_id":"00000000-0000-0000-0000-0000000000e1"}');
select throws_ok($$ select publish_article(pg_temp.id('b'), pg_temp.v('b')) $$, 'PT422');
select throws_ok($$ delete from media_assets where id = '00000000-0000-0000-0000-0000000000e1' $$, '23503');
update media_assets set public_at = now() where id = '00000000-0000-0000-0000-0000000000e1';
select publish_article(pg_temp.id('b'), pg_temp.v('b'), now() + interval '1 day');
select is_empty('select * from orphaned_public_media()', 'scheduled media is kept');
select pg_temp.as_anon();
select is_empty('select id from media_assets', 'scheduled media is not listed');
reset role;
update articles set publish_at = now() - interval '1 hour' where id = pg_temp.id('b');
select pg_temp.as_anon();
select results_eq('select object_key from media_assets', $$ values ('e1.png') $$);

-- A featured video carries its own poster, captions and transcript ----------
select pg_temp.as_owner();
insert into media_assets (id, object_key, kind, mime_type, byte_size, status, public_at) values
  ('00000000-0000-0000-0000-0000000000f1', 'f1.mp4', 'video', 'video/mp4', 100, 'ready', now()),
  ('00000000-0000-0000-0000-0000000000f2', 'f2.vtt', 'captions', 'text/vtt', 100, 'ready', now());
select lives_ok($$ select save_revision(pg_temp.id('b'), pg_temp.v('b'), '{
  "featured_media_id":"00000000-0000-0000-0000-0000000000f1",
  "featured_poster_id":"00000000-0000-0000-0000-0000000000e1",
  "featured_captions_id":"00000000-0000-0000-0000-0000000000f2",
  "featured_alt":"A demo","featured_transcript":"Hello"}') $$);
select publish_article(pg_temp.id('b'), pg_temp.v('b'));
select pg_temp.as_anon();
select results_eq('select object_key from media_assets order by 1',
  $$ values ('e1.png'), ('f1.mp4'), ('f2.vtt') $$, 'poster and captions are public too');
select results_eq(
  $$ select featured_alt, featured_transcript from public_articles where slug = 'other' $$,
  $$ values ('A demo', 'Hello') $$);

-- Withdrawal and history ---------------------------------------------------
select pg_temp.as_owner();
select archive_article(pg_temp.id('b'), pg_temp.v('b'));
select results_eq('select id from orphaned_public_media() order by 1',
  $$ values ('00000000-0000-0000-0000-0000000000e1'::uuid),
    ('00000000-0000-0000-0000-0000000000f1'::uuid),
    ('00000000-0000-0000-0000-0000000000f2'::uuid) $$);
select throws_ok($$ select publish_article(pg_temp.id('b'), pg_temp.v('b')) $$, 'PT422');
select restore_revision(pg_temp.id('a'),
  (select id from article_revisions where article_id = pg_temp.id('a') order by number limit 1),
  pg_temp.v('a'));
select pg_temp.as_anon();
select results_eq('select title from public_articles', $$ values ('Second title') $$,
  'restoring does not overwrite what is live');
select pg_temp.as_owner();
select unpublish_article(pg_temp.id('a'), pg_temp.v('a'));
insert into ids values ('c', duplicate_article(pg_temp.id('a')));
select is((select status from articles where id = pg_temp.id('c')), 'draft');
select isnt_empty($$ select 1 from audit_events where event = 'published' $$);
insert into tags (id, name, slug) values ('00000000-0000-0000-0000-0000000000d9', 'Gone', 'gone');
delete from tags where id = '00000000-0000-0000-0000-0000000000d9';
select isnt_empty($$ select 1 from audit_events where event = 'deleted' and object_type = 'tags'
  and object_id = '00000000-0000-0000-0000-0000000000d9' $$, 'deletions are recorded');
select pg_temp.as_anon();
select is_empty('select id from public_articles');
select is_empty($$ select * from resolve_slug('first-post') $$);
select throws_ok('select * from audit_events', '42501');
select throws_ok('select * from blog_settings', '42501');
select throws_ok('select * from orphaned_public_media()', '42501');
select isnt(ping(), null, 'keep-alive can read the database');

select * from finish();
rollback;
