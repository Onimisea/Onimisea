-- Blog tables. Access rules are in the next migration.

create table media_assets (
  id uuid primary key default gen_random_uuid(),
  object_key text not null unique check (object_key ~ '^[a-z0-9-]+\.(jpg|png|webp|mp4|vtt)$'),
  kind text not null check (kind in ('image', 'video', 'captions')),
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  width int check (width > 0),
  height int check (height > 0),
  duration_seconds numeric check (duration_seconds >= 0),
  original_name text check (length(original_name) <= 200),
  status text not null default 'pending' check (status in ('pending', 'ready')),
  public_at timestamptz,
  uploaded_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint media_type_and_size check (
    (kind = 'image' and mime_type in ('image/jpeg', 'image/png', 'image/webp') and byte_size <= 10485760)
    or (kind = 'video' and mime_type = 'video/mp4' and byte_size <= 209715200)
    or (kind = 'captions' and mime_type = 'text/vtt' and byte_size <= 1048576)
  ),
  constraint public_media_is_ready check (public_at is null or status = 'ready')
);

create table authors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  bio text not null default '' check (length(bio) <= 1000),
  avatar_media_id uuid references media_assets (id),
  links jsonb not null default '[]' check (jsonb_typeof(links) = 'array'),
  active boolean not null default true
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  description text not null default '' check (length(description) <= 500),
  active boolean not null default true
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  active boolean not null default true
);

create table articles (
  id uuid primary key default gen_random_uuid(),
  -- The address of the published version. Null until first published.
  slug text unique,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'unpublished', 'archived')),
  -- When the article is, or became, public. A future time means scheduled.
  publish_at timestamptz,
  published_revision_id uuid,
  working_revision_id uuid,
  lock_version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_has_revision check (
    status <> 'published'
    or (slug is not null and publish_at is not null and published_revision_id is not null)
  )
);

create table article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references articles (id),
  number int not null,
  author_id uuid not null references authors (id),
  title text not null check (length(title) <= 200),
  slug text check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  subtitle text check (length(subtitle) <= 250),
  excerpt text not null default '' check (length(excerpt) <= 400),
  body jsonb not null default '{"type":"doc","content":[]}',
  schema_version int not null default 1,
  category_id uuid references categories (id),
  -- The featured image or video, independent of the body.
  featured_media_id uuid references media_assets (id),
  featured_poster_id uuid references media_assets (id),
  featured_captions_id uuid references media_assets (id),
  featured_alt text check (length(featured_alt) <= 300),
  featured_transcript text check (length(featured_transcript) <= 20000),
  social_media_id uuid references media_assets (id),
  seo_title text check (length(seo_title) <= 70),
  seo_description text check (length(seo_description) <= 200),
  related_article_ids uuid[] not null default '{}',
  search_text text not null default '',
  reading_minutes int not null default 1,
  search tsvector generated always as (
    setweight(to_tsvector('english', title), 'A')
    || setweight(to_tsvector('english', excerpt), 'B')
    || setweight(to_tsvector('english', search_text), 'C')
  ) stored,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Set when first approved for publication. Such a revision is never edited.
  published_at timestamptz,
  unique (article_id, number),
  constraint body_size check (pg_column_size(body) <= 1048576)
);

alter table articles
  add foreign key (published_revision_id) references article_revisions (id),
  add foreign key (working_revision_id) references article_revisions (id);

create index on articles (status, publish_at desc);
create index on article_revisions (category_id);
create index on article_revisions using gin (search);

create table revision_tags (
  revision_id uuid not null references article_revisions (id) on delete cascade,
  tag_id uuid not null references tags (id),
  primary key (revision_id, tag_id)
);
create index on revision_tags (tag_id);

-- Derived from each revision; the foreign key stops referenced media being deleted.
create table revision_media (
  revision_id uuid not null references article_revisions (id) on delete cascade,
  media_id uuid not null references media_assets (id),
  primary key (revision_id, media_id)
);
create index on revision_media (media_id);

create table article_slug_redirects (
  from_slug text primary key,
  article_id uuid not null references articles (id),
  created_at timestamptz not null default now()
);

create table blog_settings (
  id boolean primary key default true check (id),
  featured_article_id uuid references articles (id),
  default_social_media_id uuid references media_assets (id)
);
insert into blog_settings default values;

create table audit_events (
  id bigint generated always as identity primary key,
  actor uuid,
  event text not null,
  object_type text not null,
  object_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role = 'owner')
);
