-- Read functions for the website, which runs entirely in the browser. They are SECURITY INVOKER, so
-- row-level security decides what each visitor can see, exactly as if they queried the tables themselves.

create function public.article_card(a public.articles) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'slug', a.slug, 'title', a.title, 'summary', a.summary, 'status', a.status, 'verification', a.verification,
    'verifiedAt', a.verified_at, 'updatedAt', a.updated_at, 'publishedAt', a.published_at, 'featuredAt', a.featured_at,
    'isProtected', a.is_protected, 'wordCount', a.word_count, 'revisionId', a.current_revision_id,
    'categorySlug', (select c.slug from public.categories c where c.id = a.category_id),
    'categoryName', (select c.name from public.categories c where c.id = a.category_id),
    'revisionNumber', (select r.revision_number from public.article_revisions r where r.id = a.current_revision_id),
    'tags', coalesce((select jsonb_agg(t.slug order by t.slug) from public.article_tags x join public.tags t on t.id = x.tag_id where x.article_id = a.id), '[]'),
    'ratingAverage', (select rt.average from public.article_rating_totals rt where rt.article_id = a.id),
    'ratingCount', coalesce((select rt.count from public.article_rating_totals rt where rt.article_id = a.id), 0),
    'sourceCount', (select count(*) from public.article_sources s where s.article_id = a.id))
$$;

create function public.web_articles(p_category text default null, p_tag text default null, p_verification text default null,
  p_featured boolean default false, p_revised boolean default false, p_letter text default null, p_sort text default 'updated',
  p_limit int default 20, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with matched as (
    select a.id, row_number() over (order by
      case when p_sort = 'title' then lower(a.title) end, case when p_featured then a.featured_at end desc,
      case when p_sort = 'published' then a.published_at end desc, a.updated_at desc, a.id) as n
    from public.articles a where a.status = 'published'
      and (p_category is null or a.category_id = (select c.id from public.categories c where c.slug = p_category))
      and (p_tag is null or exists (select 1 from public.article_tags x join public.tags t on t.id = x.tag_id where x.article_id = a.id and t.slug = p_tag))
      and (p_verification is null or a.verification::text = p_verification)
      and (not p_featured or a.featured_at is not null)
      and (not p_revised or exists (select 1 from public.article_revisions r where r.id = a.current_revision_id and r.revision_number > 1))
      and (p_letter is null or case when p_letter = '0-9' then a.title !~* '^[a-z]' else lower(left(a.title, 1)) = p_letter end)
  )
  select jsonb_build_object('total', (select count(*) from matched), 'items', coalesce((
    select jsonb_agg(public.article_card(a) order by p.n) from (select * from matched order by n
      limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)) p join public.articles a on a.id = p.id), '[]'))
$$;

create function public.web_article(p_slug text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select public.article_card(a) || jsonb_build_object('content', a.content, 'categoryId', a.category_id,
    'verificationNote', a.verification_note, 'createdBy', a.created_by,
    'verifiedBy', (select p.username from public.profiles p where p.id = a.verified_by),
    'myRating', (select r.score from public.article_ratings r where r.article_id = a.id and r.user_id = (select auth.uid())),
    'sources', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('title', s.title, 'url', s.url, 'authors', nullif(s.authors, ''),
      'publisher', nullif(s.publisher, ''), 'published', nullif(s.published, ''), 'doi', s.doi)) order by s.position)
      from public.article_sources s where s.article_id = a.id), '[]'),
    'related', case when a.status = 'published' then coalesce((select jsonb_agg(jsonb_build_object('slug', o.slug, 'title', o.title) order by r.score desc, o.title)
      from public.related_articles(a.id, 5) r join public.articles o on o.id = r.article_id), '[]') else '[]' end)
  from public.articles a where a.slug = p_slug
$$;

create function public.revision_card(r public.article_revisions) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'articleId', r.article_id, 'articleSlug', a.slug, 'articleTitle', a.title, 'number', r.revision_number,
    'baseId', r.base_revision_id, 'title', r.title, 'categoryId', r.category_id, 'tags', r.tags, 'editSummary', r.edit_summary,
    'status', r.status, 'viaAgent', r.via_agent, 'reviewNote', r.review_note, 'createdAt', r.created_at, 'size', char_length(r.content),
    'authorUsername', p.username, 'authorName', p.display_name)
  from public.articles a left join public.profiles p on p.id = r.author_id where a.id = r.article_id
$$;

create function public.web_revision(p_id bigint default null, p_slug text default null, p_number int default null) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select public.revision_card(r) || jsonb_build_object('summary', r.summary, 'content', r.content, 'sources', r.sources)
  from public.article_revisions r join public.articles a on a.id = r.article_id
  where r.id = p_id or (p_id is null and a.slug = p_slug and r.revision_number = p_number) limit 1
$$;

create function public.web_revisions(p_slug text default null, p_author text default null, p_status text default null,
  p_limit int default 50, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with matched as (
    select r.id, row_number() over (order by case when p_status = 'pending' then r.created_at end, r.id desc) as n
    from public.article_revisions r join public.articles a on a.id = r.article_id left join public.profiles p on p.id = r.author_id
    where (p_slug is null or a.slug = p_slug) and (p_author is null or p.username = p_author) and (p_status is null or r.status::text = p_status)
  )
  select jsonb_build_object('total', (select count(*) from matched), 'items', coalesce((
    select jsonb_agg(public.revision_card(r) order by p.n) from (select * from matched order by n
      limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) p join public.article_revisions r on r.id = p.id), '[]'))
$$;

create function public.web_categories() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'slug', c.slug, 'name', c.name, 'description', c.description, 'position', c.position,
    'articleCount', (select count(*) from public.articles a where a.category_id = c.id and a.status = 'published')) order by c.position, c.name), '[]')
  from public.categories c
$$;

create function public.web_tags() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'count', n) order by slug), '[]') from (
    select t.slug, count(*) as n from public.tags t join public.article_tags x on x.tag_id = t.id
    join public.articles a on a.id = x.article_id and a.status = 'published' group by t.slug order by t.slug limit 1000) t
$$;

create function public.web_totals() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('articles', (select count(*) from public.articles where status = 'published'),
    'verified', (select count(*) from public.articles where status = 'published' and verification = 'verified'),
    'revisions', (select count(*) from public.article_revisions where status = 'approved'))
$$;

create function public.profile_card(p public.profiles) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'username', p.username, 'displayName', p.display_name, 'bio', p.bio, 'website', p.website,
    'role', p.role, 'suspendedAt', p.suspended_at, 'createdAt', p.created_at,
    'edits', (select count(*) from public.article_revisions r where r.author_id = p.id and r.status = 'approved'))
$$;
-- With no username, returns the signed-in member.
create function public.web_profile(p_username text default null) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select public.profile_card(p) from public.profiles p
  where case when p_username is null then p.id = (select auth.uid()) else p.username = lower(p_username) end
$$;
create function public.web_profiles(p_query text default '', p_active_only boolean default false, p_limit int default 50, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with matched as (
    select p.id, row_number() over (order by (select count(*) from public.article_revisions r where r.author_id = p.id and r.status = 'approved') desc, p.username) as n
    from public.profiles p
    where (coalesce(p_query, '') = '' or strpos(lower(p.username), lower(p_query)) > 0 or strpos(lower(p.display_name), lower(p_query)) > 0)
      and (not p_active_only or exists (select 1 from public.article_revisions r where r.author_id = p.id and r.status = 'approved'))
  )
  select jsonb_build_object('total', (select count(*) from matched), 'items', coalesce((
    select jsonb_agg(public.profile_card(p) order by m.n) from (select * from matched order by n
      limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) m join public.profiles p on p.id = m.id), '[]'))
$$;

create function public.web_search(p_query text, p_category text default null, p_limit int default 20, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with hits as (select h.*, row_number() over (order by h.score desc, h.article_id) as n
    from public.search_keyword(left(p_query, 300), p_category, least(p_limit, 50), least(p_offset, 1000)) h)
  select jsonb_build_object('total', coalesce(max(h.total), 0), 'items',
    coalesce(jsonb_agg(public.article_card(a) || jsonb_build_object('score', h.score, 'excerpt', h.excerpt) order by h.n), '[]'))
  from hits h join public.articles a on a.id = h.article_id
$$;
create function public.web_suggest(p_query text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'title', title) order by starts desc, near desc, title), '[]') from (
    select a.slug, a.title, strpos(lower(a.title), lower(left(p_query, 100))) = 1 as starts, extensions.similarity(a.title, left(p_query, 100)) as near
    from public.articles a where a.status = 'published'
      and (strpos(lower(a.title), lower(left(p_query, 100))) > 0 or extensions.similarity(a.title, left(p_query, 100)) > 0.3)
    order by starts desc, near desc, a.title limit 8) s
$$;

-- For signed-in members and staff.
create function public.web_drafts() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(public.article_card(a) order by a.updated_at desc), '[]') from public.articles a
  where a.created_by = (select auth.uid()) and a.status in ('draft', 'pending')
$$;
create function public.web_reports(p_view text default 'open', p_limit int default 20, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with matched as (
    select r.*, row_number() over (order by case when p_view = 'open' then r.created_at end, r.created_at desc) as n from public.reports r
    where case p_view when 'mine' then r.reporter_id = (select auth.uid()) when 'open' then r.status in ('open', 'reviewing') else r.status in ('resolved', 'dismissed') end
  )
  select jsonb_build_object('total', (select count(*) from matched), 'items', coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id, 'articleSlug', a.slug, 'articleTitle', a.title, 'revisionNumber', v.revision_number, 'reason', r.reason, 'quote', r.quote,
    'details', r.details, 'evidenceUrl', r.evidence_url, 'status', r.status, 'resolutionNote', r.resolution_note, 'createdAt', r.created_at,
    'resolvedAt', r.resolved_at, 'reporter', p.username, 'resolver', m.username) order by r.n), '[]'))
  from (select * from matched order by n limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) r
  join public.articles a on a.id = r.article_id left join public.article_revisions v on v.id = r.revision_id
  left join public.profiles p on p.id = r.reporter_id left join public.profiles m on m.id = r.resolved_by
$$;
create function public.web_admin_counts() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('published', count(*) filter (where status = 'published'), 'drafts', count(*) filter (where status = 'draft'),
    'verified', count(*) filter (where status = 'published' and verification = 'verified'),
    'needsReview', count(*) filter (where status = 'published' and verification = 'needs_review'),
    'disputed', count(*) filter (where status = 'published' and verification = 'disputed'),
    'unsourced', count(*) filter (where status = 'published' and not exists (select 1 from public.article_sources s where s.article_id = a.id)),
    'pendingRevisions', (select count(*) from public.article_revisions where status = 'pending'),
    'openReports', (select count(*) from public.reports where status in ('open', 'reviewing')),
    'members', (select count(*) from public.profiles), 'suspended', (select count(*) from public.profiles where suspended_at is not null))
  from public.articles a
$$;
create function public.web_admin_articles(p_query text default '', p_status text default null, p_limit int default 50, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with matched as (
    select a.id, row_number() over (order by a.updated_at desc, a.id) as n from public.articles a
    where (coalesce(p_query, '') = '' or strpos(lower(a.title), lower(p_query)) > 0) and (p_status is null or a.status::text = p_status)
  )
  select jsonb_build_object('total', (select count(*) from matched), 'items', coalesce((
    select jsonb_agg(public.article_card(a) order by p.n) from (select * from matched order by n
      limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) p join public.articles a on a.id = p.id), '[]'))
$$;
create function public.web_audit_log(p_limit int default 50, p_offset int default 0) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('total', (select count(*) from public.audit_log), 'items', coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'action', l.action, 'details', l.details, 'createdAt', l.created_at, 'actor', p.username, 'target', t.username,
    'articleSlug', a.slug, 'articleTitle', a.title) order by l.id desc), '[]'))
  from (select * from public.audit_log order by id desc limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) l
  left join public.profiles p on p.id = l.actor_id left join public.profiles t on t.id = l.target_user_id left join public.articles a on a.id = l.article_id
$$;

-- Hourly limits for each member. There is no server in front of the database, so they are enforced here.
create function public.throttle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.hit_rate_limit(tg_argv[0] || ':' || auth.uid(), tg_argv[1]::int, 3600)
    then raise exception 'rate_limited'; end if;
  return new;
end $$;
create trigger throttle_revisions before insert on public.article_revisions for each row execute function public.throttle('save', '40');
create trigger throttle_reports before insert on public.reports for each row execute function public.throttle('report', '20');
create trigger throttle_ratings before insert on public.article_ratings for each row execute function public.throttle('rate', '60');

revoke execute on function public.throttle() from public, anon, authenticated;
revoke execute on function public.web_drafts(), public.web_reports(text, int, int), public.web_admin_counts(),
  public.web_admin_articles(text, text, int, int), public.web_audit_log(int, int) from public, anon;
grant execute on function public.web_drafts(), public.web_reports(text, int, int), public.web_admin_counts(),
  public.web_admin_articles(text, text, int, int), public.web_audit_log(int, int) to authenticated;
