-- AI Readroom: tables, constraints and indexes.
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create type public.user_role as enum ('contributor', 'editor', 'moderator', 'admin');
create type public.article_status as enum ('draft', 'pending', 'published', 'archived');
create type public.verification_status as enum ('unverified', 'needs_review', 'verified', 'disputed');
create type public.revision_status as enum ('draft', 'pending', 'approved', 'rejected');
create type public.report_reason as enum
  ('misinformation', 'outdated', 'missing_citation', 'bias', 'vandalism', 'copyright', 'other');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{2,29}$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  bio text not null default '' check (char_length(bio) <= 600),
  website text check (website is null or (website ~ '^https?://' and char_length(website) <= 300)),
  role public.user_role not null default 'contributor',
  suspended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null unique check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  position int not null default 0
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(title) between 2 and 160),
  summary text not null default '' check (char_length(summary) <= 500),
  content text not null default '' check (char_length(content) <= 200000),
  category_id bigint references public.categories (id) on delete set null,
  status public.article_status not null default 'draft',
  verification public.verification_status not null default 'unverified',
  verification_note text not null default '' check (char_length(verification_note) <= 1000),
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  is_protected boolean not null default false,
  featured_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  current_revision_id bigint,
  word_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  search tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, title), 'A') ||
    setweight(to_tsvector('english'::regconfig, summary), 'B') ||
    setweight(to_tsvector('english'::regconfig, content), 'C')
  ) stored
);
create index articles_search_idx on public.articles using gin (search);
create index articles_title_trgm_idx on public.articles using gin (title extensions.gin_trgm_ops);
create index articles_recent_idx on public.articles (updated_at desc, id) where status = 'published';
create index articles_featured_idx on public.articles (featured_at desc) where featured_at is not null;
create index articles_category_idx on public.articles (category_id) where status = 'published';
create index articles_creator_idx on public.articles (created_by);

-- Every revision stores a full snapshot, so any version can be shown or restored on its own.
create table public.article_revisions (
  id bigint generated always as identity primary key,
  article_id uuid not null references public.articles (id) on delete cascade,
  revision_number int not null,
  base_revision_id bigint references public.article_revisions (id) on delete set null,
  title text not null,
  summary text not null,
  content text not null,
  category_id bigint references public.categories (id) on delete set null,
  tags text[] not null default '{}',
  sources jsonb not null default '[]',
  edit_summary text not null default '' check (char_length(edit_summary) <= 300),
  status public.revision_status not null,
  -- True when software sent this through the submission API on the author's behalf.
  via_agent boolean not null default false,
  author_id uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text not null default '' check (char_length(review_note) <= 1000),
  created_at timestamptz not null default now(),
  unique (article_id, revision_number)
);
create index revisions_pending_idx on public.article_revisions (created_at) where status = 'pending';
create index revisions_author_idx on public.article_revisions (author_id, created_at desc);
alter table public.articles add constraint articles_current_revision_fk
  foreign key (current_revision_id) references public.article_revisions (id) on delete set null;

create table public.tags (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 50)
);
create table public.article_tags (
  article_id uuid not null references public.articles (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (article_id, tag_id)
);
create index article_tags_tag_idx on public.article_tags (tag_id);

create table public.article_sources (
  article_id uuid not null references public.articles (id) on delete cascade,
  position int not null,
  title text not null,
  url text,
  authors text not null default '',
  publisher text not null default '',
  published text not null default '',
  doi text,
  primary key (article_id, position)
);

create table public.article_ratings (
  article_id uuid not null references public.articles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (article_id, user_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  article_id uuid not null references public.articles (id) on delete cascade,
  revision_id bigint references public.article_revisions (id) on delete set null,
  reporter_id uuid references public.profiles (id) on delete set null,
  reason public.report_reason not null,
  quote text not null default '' check (char_length(quote) <= 1000),
  details text not null check (char_length(details) between 10 and 4000),
  evidence_url text check (evidence_url is null or (evidence_url ~ '^https?://' and char_length(evidence_url) <= 2000)),
  status public.report_status not null default 'open',
  resolution_note text not null default '' check (char_length(resolution_note) <= 2000),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index reports_queue_idx on public.reports (status, created_at);
create unique index reports_one_open_per_user on public.reports (article_id, reporter_id, reason)
  where status in ('open', 'reviewing');

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  article_id uuid references public.articles (id) on delete set null,
  target_user_id uuid references public.profiles (id) on delete set null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_recent_idx on public.audit_log (created_at desc);

-- Passages used for semantic search. The vector size matches gte-small.
create table public.article_chunks (
  article_id uuid not null references public.articles (id) on delete cascade,
  chunk_index int not null,
  revision_id bigint not null references public.article_revisions (id) on delete cascade,
  heading text not null default '',
  content text not null,
  embedding extensions.vector(384) not null,
  primary key (article_id, chunk_index)
);
create index article_chunks_embedding_idx on public.article_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- Personal tokens for the submission API. Only a SHA-256 hash is stored.
create table public.api_tokens (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index api_tokens_user_idx on public.api_tokens (user_id);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
