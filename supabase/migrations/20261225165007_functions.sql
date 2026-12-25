-- All writes go through these functions. They check permissions themselves, so the rules hold
-- for the web app, the Supabase Data API and any future client.

create function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and suspended_at is null
$$;

create function public.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_role_name() in ('moderator', 'admin'), false)
$$;

create function public.require_role(allowed public.user_role[]) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare r public.user_role;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  r := public.current_role_name();
  if r is null then raise exception 'account_suspended' using errcode = 'P0001'; end if;
  if not (r = any (allowed)) then raise exception 'forbidden' using errcode = 'P0001'; end if;
  return auth.uid();
end $$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  final text;
begin
  -- The username is user input. Fall back to a neutral one; never derive it from the email address.
  if wanted ~ '^[a-z0-9][a-z0-9_-]{2,29}$'
     and not exists (select 1 from public.profiles where username = wanted) then
    final := wanted;
  else
    final := 'reader-' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;
  insert into public.profiles (id, username, display_name) values (new.id, final, final);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.log_action(p_action text, p_article uuid, p_user uuid, p_details jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, article_id, target_user_id, details)
  values (auth.uid(), p_action, p_article, p_user, coalesce(p_details, '{}'))
$$;

create function public.validate_sources(p_sources jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare s jsonb;
begin
  if jsonb_typeof(p_sources) <> 'array' or jsonb_array_length(p_sources) > 200 then
    raise exception 'invalid_sources';
  end if;
  for s in select value from jsonb_array_elements(p_sources) loop
    if jsonb_typeof(s) <> 'object'
       or coalesce(char_length(s ->> 'title'), 0) not between 1 and 500
       or coalesce(char_length(s ->> 'url'), 0) > 2000
       or (coalesce(s ->> 'url', '') <> '' and (s ->> 'url') !~ '^https?://')
       or (coalesce(s ->> 'doi', '') <> '' and (s ->> 'doi') !~ '^10\.[0-9]{4,9}/\S+$')
       or char_length(coalesce(s ->> 'authors', '') || coalesce(s ->> 'publisher', '') || coalesce(s ->> 'published', '')) > 1200
    then raise exception 'invalid_sources'; end if;
  end loop;
end $$;

-- Copies an approved revision onto the live article and replaces its tags and sources.
create function public.apply_revision(p_revision bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.article_revisions;
begin
  select * into strict r from public.article_revisions where id = p_revision;
  update public.articles set
    title = r.title, summary = r.summary, content = r.content, category_id = r.category_id,
    current_revision_id = r.id,
    word_count = coalesce(array_length(regexp_split_to_array(btrim(r.content), '\s+'), 1), 0),
    status = 'published', published_at = coalesce(published_at, now()), updated_at = now(),
    -- A check applies to the text that was checked. New text needs a new check.
    verification = case when verification = 'verified' then 'needs_review' else verification end,
    verified_by = null, verified_at = null
  where id = r.article_id;

  insert into public.tags (slug) select distinct unnest(r.tags) on conflict (slug) do nothing;
  delete from public.article_tags where article_id = r.article_id;
  insert into public.article_tags (article_id, tag_id)
    select r.article_id, t.id from public.tags t where t.slug = any (r.tags);

  delete from public.article_sources where article_id = r.article_id;
  insert into public.article_sources (article_id, position, title, url, authors, publisher, published, doi)
    select r.article_id, s.ord, s.v ->> 'title', nullif(s.v ->> 'url', ''), coalesce(s.v ->> 'authors', ''),
           coalesce(s.v ->> 'publisher', ''), coalesce(s.v ->> 'published', ''), nullif(s.v ->> 'doi', '')
    from jsonb_array_elements(r.sources) with ordinality as s (v, ord);
end $$;

-- Creates an article (p_article null) or proposes a new revision of one.
-- Editors and above publish directly; contributors go to the review queue.
create function public.save_article(
  p_article uuid, p_base_revision bigint, p_slug text, p_title text, p_summary text, p_content text,
  p_category bigint, p_tags text[], p_sources jsonb, p_edit_summary text, p_as_draft boolean default false,
  p_via_agent boolean default false
) returns table (article_id uuid, article_slug text, revision_id bigint, result public.revision_status)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_role(array['contributor', 'editor', 'moderator', 'admin']::public.user_role[]);
  my_role public.user_role := public.current_role_name();
  a public.articles;
  direct boolean;
  st public.revision_status;
  rid bigint;
  n int;
begin
  perform public.validate_sources(p_sources);
  if coalesce(array_length(p_tags, 1), 0) > 12 or exists (
    select 1 from unnest(p_tags) t where t !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(t) > 50
  ) then raise exception 'invalid_tags'; end if;
  if char_length(btrim(p_title)) not between 2 and 160 or char_length(p_summary) > 500
     or char_length(p_content) > 200000 then raise exception 'invalid_article'; end if;
  if not p_as_draft and (char_length(btrim(p_summary)) < 20 or char_length(btrim(p_content)) < 100) then
    raise exception 'article_too_short';
  end if;

  if p_article is null then
    begin
      insert into public.articles (slug, title, summary, content, category_id, created_by)
      values (p_slug, btrim(p_title), btrim(p_summary), p_content, p_category, uid) returning * into a;
    exception when unique_violation then raise exception 'slug_taken'; end;
  else
    -- The row lock serialises concurrent saves of the same article.
    select * into a from public.articles where id = p_article for update;
    if not found or (a.status in ('draft', 'pending') and a.created_by is distinct from uid and not public.is_moderator())
      then raise exception 'not_found'; end if;
    if a.status = 'archived' then raise exception 'article_archived'; end if;
    if a.is_protected and not public.is_moderator() then raise exception 'article_protected'; end if;
    if a.status = 'published' and a.current_revision_id is distinct from p_base_revision
      then raise exception 'edit_conflict'; end if;
    if p_as_draft and a.status = 'published' then raise exception 'invalid_article'; end if;
  end if;

  -- A person always reviews what software submits, whatever the account's role.
  direct := my_role in ('editor', 'moderator', 'admin') and not p_via_agent;
  st := case when p_as_draft then 'draft' when direct then 'approved' else 'pending' end;

  -- A newer submission replaces the same author's unreviewed one.
  if p_article is not null then
    update public.article_revisions r set status = 'rejected', reviewed_at = now(),
      review_note = 'Replaced by a newer submission from the same author.'
    where r.article_id = a.id and r.author_id = uid and r.status in ('draft', 'pending');
  end if;

  select coalesce(max(r.revision_number), 0) + 1 into n from public.article_revisions r where r.article_id = a.id;
  insert into public.article_revisions (article_id, revision_number, base_revision_id, title, summary, content,
    category_id, tags, sources, edit_summary, status, via_agent, author_id, reviewed_by, reviewed_at)
  values (a.id, n, a.current_revision_id, btrim(p_title), btrim(p_summary), p_content, p_category,
    coalesce(p_tags, '{}'), p_sources, coalesce(p_edit_summary, ''), st, p_via_agent, uid,
    case when direct and not p_as_draft then uid end, case when direct and not p_as_draft then now() end)
  returning id into rid;

  if st = 'approved' then
    perform public.apply_revision(rid);
  elsif a.status <> 'published' then
    update public.articles set title = btrim(p_title), summary = btrim(p_summary), content = p_content,
      category_id = p_category, updated_at = now(), current_revision_id = rid,
      status = case when p_as_draft then 'draft' else 'pending' end::public.article_status
    where id = a.id;
  end if;
  return query select a.id, a.slug, rid, st;
end $$;

create function public.review_revision(p_revision bigint, p_approve boolean, p_note text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['moderator', 'admin']::public.user_role[]);
  r public.article_revisions;
  a public.articles;
begin
  select * into r from public.article_revisions where id = p_revision;
  if not found then raise exception 'not_found'; end if;
  select * into a from public.articles where id = r.article_id for update;
  select * into r from public.article_revisions where id = p_revision for update;
  if r.status <> 'pending' then raise exception 'already_reviewed'; end if;
  if p_approve and a.status = 'archived' then raise exception 'article_archived'; end if;
  -- Approving a stale proposal would silently undo edits made since it was written.
  if p_approve and a.status = 'published' and r.base_revision_id is distinct from a.current_revision_id
    then raise exception 'edit_conflict'; end if;
  update public.article_revisions set status = case when p_approve then 'approved' else 'rejected' end::public.revision_status,
    reviewed_by = uid, reviewed_at = now(), review_note = coalesce(p_note, '') where id = r.id;
  if p_approve then
    perform public.apply_revision(r.id);
  elsif a.status = 'pending' then
    update public.articles set status = 'draft' where id = a.id;
  end if;
  perform public.log_action(case when p_approve then 'revision.approve' else 'revision.reject' end, a.id, r.author_id,
    jsonb_build_object('revision', r.revision_number, 'note', coalesce(p_note, '')));
  return a.id;
end $$;

create function public.restore_revision(p_revision bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['moderator', 'admin']::public.user_role[]);
  r public.article_revisions; rid bigint; n int; cur bigint;
begin
  select * into r from public.article_revisions where id = p_revision and status = 'approved';
  if not found then raise exception 'not_found'; end if;
  select current_revision_id into cur from public.articles where id = r.article_id for update;
  if cur = r.id then raise exception 'already_current'; end if;
  select max(revision_number) + 1 into n from public.article_revisions where article_id = r.article_id;
  insert into public.article_revisions (article_id, revision_number, base_revision_id, title, summary, content,
    category_id, tags, sources, edit_summary, status, author_id, reviewed_by, reviewed_at)
  values (r.article_id, n, cur, r.title, r.summary, r.content, r.category_id, r.tags, r.sources,
    'Restored revision ' || r.revision_number, 'approved', uid, uid, now()) returning id into rid;
  perform public.apply_revision(rid);
  perform public.log_action('revision.restore', r.article_id, null, jsonb_build_object('restored', r.revision_number));
  return rid;
end $$;

create function public.set_verification(p_article uuid, p_revision bigint, p_status public.verification_status, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['moderator', 'admin']::public.user_role[]);
  a public.articles;
begin
  select * into a from public.articles where id = p_article and status = 'published' for update;
  if not found then raise exception 'not_found'; end if;
  if a.current_revision_id is distinct from p_revision then raise exception 'edit_conflict'; end if;
  if p_status = 'verified' and not exists (select 1 from public.article_sources s where s.article_id = a.id)
    then raise exception 'sources_required'; end if;
  update public.articles set verification = p_status, verification_note = coalesce(p_note, ''),
    verified_by = case when p_status = 'verified' then uid end,
    verified_at = case when p_status = 'verified' then now() end where id = a.id;
  perform public.log_action('article.verification', a.id, null, jsonb_build_object('status', p_status, 'note', coalesce(p_note, '')));
end $$;

create function public.set_article_flag(p_article uuid, p_flag text, p_value boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.articles;
begin
  perform public.require_role(array['moderator', 'admin']::public.user_role[]);
  select * into a from public.articles where id = p_article for update;
  if not found then raise exception 'not_found'; end if;
  if p_flag = 'featured' then
    if a.status <> 'published' then raise exception 'not_published'; end if;
    update public.articles set featured_at = case when p_value then now() end where id = a.id;
  elsif p_flag = 'protected' then
    update public.articles set is_protected = p_value where id = a.id;
  elsif p_flag = 'archived' then
    -- An article that was never approved cannot be published by toggling the archive flag.
    if a.published_at is null then raise exception 'not_published'; end if;
    update public.articles set status = case when p_value then 'archived' else 'published' end::public.article_status,
      featured_at = case when p_value then null else featured_at end where id = a.id;
  else raise exception 'invalid_flag'; end if;
  perform public.log_action('article.' || p_flag, a.id, null, jsonb_build_object('value', p_value));
end $$;

create function public.rate_article(p_article uuid, p_score int) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_role(array['contributor', 'editor', 'moderator', 'admin']::public.user_role[]);
begin
  if p_score not between 1 and 5 then raise exception 'invalid_score'; end if;
  if not exists (select 1 from public.articles where id = p_article and status = 'published')
    then raise exception 'not_found'; end if;
  insert into public.article_ratings (article_id, user_id, score) values (p_article, uid, p_score)
  on conflict (article_id, user_id) do update set score = excluded.score, updated_at = now();
end $$;

create function public.submit_report(p_article uuid, p_reason public.report_reason, p_quote text, p_details text, p_evidence text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['contributor', 'editor', 'moderator', 'admin']::public.user_role[]);
  rid bigint; rev bigint;
begin
  select current_revision_id into rev from public.articles where id = p_article and status = 'published';
  if not found then raise exception 'not_found'; end if;
  begin
    insert into public.reports (article_id, revision_id, reporter_id, reason, quote, details, evidence_url)
    values (p_article, rev, uid, p_reason, coalesce(p_quote, ''), btrim(p_details), nullif(p_evidence, '')) returning id into rid;
  exception when unique_violation then raise exception 'already_reported'; end;
  return rid;
end $$;

create function public.update_report(p_report bigint, p_status public.report_status, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['moderator', 'admin']::public.user_role[]);
  r public.reports;
  closing boolean := p_status in ('resolved', 'dismissed');
begin
  if closing and char_length(btrim(coalesce(p_note, ''))) < 5 then raise exception 'note_required'; end if;
  begin
    update public.reports set status = p_status, resolution_note = coalesce(p_note, ''),
      resolved_by = case when closing then uid end, resolved_at = case when closing then now() end
    where id = p_report returning * into r;
  exception when unique_violation then raise exception 'already_reported'; end;
  if r.id is null then raise exception 'not_found'; end if;
  perform public.log_action('report.' || p_status, r.article_id, null, jsonb_build_object('report', r.id, 'note', coalesce(p_note, '')));
end $$;

create function public.update_profile(p_username text, p_display_name text, p_bio text, p_website text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_role(array['contributor', 'editor', 'moderator', 'admin']::public.user_role[]);
begin
  update public.profiles set username = lower(p_username), display_name = btrim(p_display_name),
    bio = btrim(coalesce(p_bio, '')), website = nullif(btrim(coalesce(p_website, '')), '') where id = uid;
exception
  when unique_violation then raise exception 'username_taken';
  when check_violation then raise exception 'invalid_profile';
end $$;

create function public.set_user_access(p_user uuid, p_role public.user_role, p_suspended boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_role(array['admin']::public.user_role[]);
begin
  -- Admins cannot change themselves, so the last admin cannot be locked out.
  if p_user = uid then raise exception 'cannot_change_self'; end if;
  update public.profiles set role = p_role,
    suspended_at = case when p_suspended then coalesce(suspended_at, now()) end where id = p_user;
  if not found then raise exception 'not_found'; end if;
  perform public.log_action('user.access', null, p_user, jsonb_build_object('role', p_role, 'suspended', p_suspended));
end $$;

create function public.save_category(p_id bigint, p_slug text, p_name text, p_description text, p_position int) returns bigint
language plpgsql security definer set search_path = '' as $$
declare cid bigint;
begin
  perform public.require_role(array['admin']::public.user_role[]);
  if p_id is null then
    insert into public.categories (slug, name, description, position)
    values (p_slug, btrim(p_name), btrim(p_description), p_position) returning id into cid;
  else
    update public.categories set slug = p_slug, name = btrim(p_name), description = btrim(p_description),
      position = p_position where id = p_id returning id into cid;
    if cid is null then raise exception 'not_found'; end if;
  end if;
  perform public.log_action('category.save', null, null, jsonb_build_object('category', p_slug));
  return cid;
exception
  when unique_violation then raise exception 'category_exists';
  when check_violation then raise exception 'invalid_category';
end $$;

create function public.delete_category(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare s text;
begin
  perform public.require_role(array['admin']::public.user_role[]);
  if exists (select 1 from public.articles where category_id = p_id) then raise exception 'category_in_use'; end if;
  delete from public.categories where id = p_id returning slug into s;
  if s is null then raise exception 'not_found'; end if;
  perform public.log_action('category.delete', null, null, jsonb_build_object('category', s));
end $$;

create function public.create_api_token(p_name text, p_hash text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_role(array['contributor', 'editor', 'moderator', 'admin']::public.user_role[]);
  tid bigint;
begin
  if (select count(*) from public.api_tokens where user_id = uid) >= 5 then raise exception 'too_many_tokens'; end if;
  insert into public.api_tokens (user_id, name, token_hash) values (uid, btrim(p_name), p_hash) returning id into tid;
  return tid;
exception when check_violation then raise exception 'invalid_token_name';
end $$;

create function public.revoke_api_token(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from public.api_tokens where id = p_id and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
end $$;

-- Keyword search with a typo-tolerant title match. Articles must contain every word; if none does, as with
-- many questions, those containing at least half of them are returned instead. `total` lets callers page without a second query.
create function public.search_keyword(p_query text, p_category text default null, p_limit int default 20, p_offset int default 0)
returns table (article_id uuid, score real, excerpt text, total bigint)
language sql stable security invoker set search_path = '' as $$
  with strict as (select websearch_to_tsquery('english', p_query) as ts), words as (
    select tsvector_to_array(to_tsvector('english', p_query)) as list
  ), q as (
    select case when loose then replace(plainto_tsquery('english', p_query)::text, ' & ', ' | ')::tsquery else ts end as ts,
      case when loose then list else '{}'::text[] end as list
    from (select s.ts, w.list, cardinality(w.list) > 1 and p_query !~ '"|(^| )-' and not exists (
        select 1 from public.articles a left join public.categories c on c.id = a.category_id
        where a.status = 'published' and (p_category is null or c.slug = p_category) and a.search @@ s.ts) as loose
      from strict s cross join words w) x
  ), hits as (
    select a.id, a.content, a.summary,
      (ts_rank_cd(a.search, q.ts, 32) + extensions.similarity(a.title, p_query)
        + case when lower(a.title) = lower(p_query) then 2 else 0 end)::real as score
    from public.articles a cross join q
    left join public.categories c on c.id = a.category_id
    where a.status = 'published' and (p_category is null or c.slug = p_category)
      and ((a.search @@ q.ts and 2 * (select count(*) from unnest(q.list) w where w = any (tsvector_to_array(a.search))) >= cardinality(q.list))
        or a.title operator(extensions.%) p_query or a.title ilike '%' || replace(replace(replace(p_query, '\', '\\'), '%', '\%'), '_', '\_') || '%')
  ), page as (
    select h.*, count(*) over () as total from hits h order by h.score desc, h.id
    limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  )
  select p.id, p.score,
    ts_headline('english', p.summary || ' ' || p.content, q.ts, 'MaxWords=36, MinWords=18, StartSel=⟦, StopSel=⟧'), p.total
  from page p cross join q order by p.score desc, p.id
$$;

create function public.search_semantic(p_embedding extensions.vector(384), p_category text default null, p_limit int default 20)
returns table (article_id uuid, similarity real, heading text, passage text)
language sql stable security invoker set search_path = '' as $$
  with nearest as (
    select ch.article_id, ch.heading, ch.content, ch.embedding operator(extensions.<=>) p_embedding as distance
    from public.article_chunks ch
    join public.articles a on a.id = ch.article_id and a.status = 'published' and a.current_revision_id = ch.revision_id
    left join public.categories c on c.id = a.category_id
    where p_category is null or c.slug = p_category
    order by ch.embedding operator(extensions.<=>) p_embedding
    limit least(greatest(p_limit, 1), 100) * 4
  ), best as (
    select distinct on (n.article_id) n.* from nearest n order by n.article_id, n.distance
  )
  select b.article_id, (1 - b.distance)::real, b.heading, b.content from best b
  order by b.distance limit least(greatest(p_limit, 1), 100)
$$;

-- Shared tags count most, then category, then closeness of meaning where embeddings exist.
create function public.related_articles(p_article uuid, p_limit int default 5)
returns table (article_id uuid, score real)
language sql stable security invoker set search_path = '' as $$
  with me as (select id, category_id from public.articles where id = p_article),
  shared as (
    select o.article_id, count(*) as n from public.article_tags mine
    join public.article_tags o on o.tag_id = mine.tag_id and o.article_id <> mine.article_id
    where mine.article_id = p_article group by o.article_id
  ), lead as (select embedding from public.article_chunks where article_id = p_article and chunk_index = 0),
  close as (
    select ch.article_id, 1 - (ch.embedding operator(extensions.<=>) lead.embedding) as sim
    from public.article_chunks ch cross join lead where ch.chunk_index = 0 and ch.article_id <> p_article
    order by ch.embedding operator(extensions.<=>) lead.embedding limit 20
  )
  select a.id, (coalesce(s.n, 0) * 2 + case when a.category_id = me.category_id then 1 else 0 end + coalesce(cl.sim, 0) * 2)::real
  from public.articles a cross join me
  left join shared s on s.article_id = a.id left join close cl on cl.article_id = a.id
  where a.status = 'published' and a.id <> me.id
    and (s.n is not null or a.category_id = me.category_id or cl.sim > 0.8)
  order by 2 desc, a.title limit least(greatest(p_limit, 1), 20)
$$;

-- Fixed-window limiter shared by every server instance. Returns false once the limit is passed.
create function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds); h int;
begin
  insert into public.rate_limits (key, window_start) values (p_key, w)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1 returning hits into h;
  if random() < 0.01 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return h <= p_limit;
end $$;
