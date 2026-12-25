-- Row-level security. The browser never writes to a table directly: there are no write policies,
-- and write grants are revoked. Writes happen only in the functions from the previous migration.
create view public.article_rating_totals with (security_invoker = false) as
  select r.article_id, round(avg(r.score), 2)::float8 as average, count(*)::int as count
  from public.article_ratings r join public.articles a on a.id = r.article_id and a.status = 'published'
  group by r.article_id;

do $$ declare t text; begin
  foreach t in array array['profiles','categories','articles','article_revisions','tags','article_tags',
    'article_sources','article_ratings','reports','audit_log','article_chunks','api_tokens','rate_limits'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t not in ('rate_limits', 'api_tokens') then execute format('grant select on public.%I to anon, authenticated', t); end if;
  end loop;
end $$;
revoke all on public.article_rating_totals from anon, authenticated;
grant select on public.article_rating_totals to anon, authenticated;
grant select (id, name, created_at, last_used_at, user_id) on public.api_tokens to authenticated;
grant usage on schema extensions to anon, authenticated;

create policy "profiles are public" on public.profiles for select using (true);
create policy "categories are public" on public.categories for select using (true);
create policy "tags are public" on public.tags for select using (true);

create policy "published articles are public" on public.articles for select
  using (status = 'published' or created_by = (select auth.uid()) or (select public.is_moderator()));
create policy "approved revisions are public" on public.article_revisions for select using (
  (status = 'approved' and exists (select 1 from public.articles a where a.id = article_id and a.status = 'published'))
  or author_id = (select auth.uid()) or (select public.is_moderator()));
create policy "tags follow their article" on public.article_tags for select
  using (exists (select 1 from public.articles a where a.id = article_id));
create policy "sources follow their article" on public.article_sources for select
  using (exists (select 1 from public.articles a where a.id = article_id));
create policy "passages follow their article" on public.article_chunks for select
  using (exists (select 1 from public.articles a where a.id = article_id and a.status = 'published'));
create policy "own tokens only" on public.api_tokens for select using (user_id = (select auth.uid()));
create policy "own ratings only" on public.article_ratings for select using (user_id = (select auth.uid()));
create policy "own reports or moderator" on public.reports for select
  using (reporter_id = (select auth.uid()) or (select public.is_moderator()));
create policy "moderators read the log" on public.audit_log for select using ((select public.is_moderator()));

-- Functions are executable by everyone by default. Close that, then open what each role needs.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_moderator(), public.current_role_name() to anon, authenticated;
grant execute on function
  public.search_keyword(text, text, int, int),
  public.search_semantic(extensions.vector, text, int),
  public.related_articles(uuid, int) to anon, authenticated;
grant execute on function
  public.save_article(uuid, bigint, text, text, text, text, bigint, text[], jsonb, text, boolean, boolean),
  public.create_api_token(text, text),
  public.revoke_api_token(bigint),
  public.review_revision(bigint, boolean, text),
  public.restore_revision(bigint),
  public.set_verification(uuid, bigint, public.verification_status, text),
  public.set_article_flag(uuid, text, boolean),
  public.rate_article(uuid, int),
  public.submit_report(uuid, public.report_reason, text, text, text),
  public.update_report(bigint, public.report_status, text),
  public.update_profile(text, text, text, text),
  public.set_user_access(uuid, public.user_role, boolean),
  public.save_category(bigint, text, text, text, int),
  public.delete_category(bigint) to authenticated;
