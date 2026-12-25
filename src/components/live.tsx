"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { getVersion, subscribe } from "@/data/store";
import { Forbidden, NotFound, Redirect } from "@/data/viewer";
import type { View } from "@/views/view";
import { SearchBox } from "./search-box";
import { PageTitle } from "./ui";

const views = {
  home: () => import("@/views/home"), article: () => import("@/views/article"), articles: () => import("@/views/articles"), "a-z": () => import("@/views/a-z"),
  categories: () => import("@/views/categories"), category: () => import("@/views/category"), tags: () => import("@/views/tags"), tag: () => import("@/views/tag"),
  contributors: () => import("@/views/contributors"), contributor: () => import("@/views/contributor"), featured: () => import("@/views/featured"),
  recent: () => import("@/views/recent"), datasets: () => import("@/views/datasets"), search: () => import("@/views/search"), random: () => import("@/views/random"),
  history: () => import("@/views/history"), revision: () => import("@/views/revision"), compare: () => import("@/views/compare"),
  edit: () => import("@/views/edit"), report: () => import("@/views/report"), new: () => import("@/views/new"), account: () => import("@/views/account"),
  login: () => import("@/views/login"), signup: () => import("@/views/signup"), "forgot-password": () => import("@/views/forgot-password"),
  "reset-password": () => import("@/views/reset-password"), confirm: () => import("@/views/confirm"), moderation: () => import("@/views/moderation"),
  "admin-sign-in": () => import("@/views/admin-sign-in"), "admin/overview": () => import("@/views/admin/overview"), "admin/articles": () => import("@/views/admin/articles"),
  "admin/log": () => import("@/views/admin/log"), "admin/members": () => import("@/views/admin/members"), "admin/review": () => import("@/views/admin/review"),
  "admin/subjects": () => import("@/views/admin/subjects"),
} satisfies Record<string, () => Promise<{ default: View }>>;
export type ViewName = keyof typeof views;

export const Loading = () => <><p role="status" className="py-8 text-muted">Loading…</p><noscript><p>This page needs JavaScript. Every article can also be read without it.</p></noscript></>;
export const PageNotFound = () => <><PageTitle intro="The address may be wrong, or the page may have been removed.">Page not found</PageTitle><SearchBox /><p className="mt-5"><Link href="/articles">Browse all articles</Link></p></>;
const AccessDenied = () => <><PageTitle intro="Your account doesn't have permission to open this page.">Access denied</PageTitle><Link href="/">Go to the homepage</Link></>;
const Failed = ({ retry }: { retry: () => void }) => <div role="alert"><h1 className="mb-3 text-[2rem]">This page couldn’t load</h1><p className="mb-5 font-read text-[1.125rem]">Check your connection, then try again.</p><button className="btn" onClick={retry}>Try again</button></div>;

interface Props { view: ViewName; params?: Record<string, string>; children?: ReactNode }

/**
 * Shows a view with current data. `children` is the same view as it was when the site was built: search engines and
 * the first moment of a visit see that, and then the browser loads the view again from the database.
 */
export function Live(props: Props) {
  const built = props.children ?? <Loading />;
  return <Suspense fallback={built}><Runner {...props}>{built}</Runner></Suspense>;
}

function Runner({ view, params, children }: Props) {
  const router = useRouter();
  const query = useSearchParams().toString();
  const version = useSyncExternalStore(subscribe, getVersion, () => 0);
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState<ReactNode>(null);
  const args = JSON.stringify(params ?? {});

  useEffect(() => {
    let current = true;
    const show = (node: ReactNode) => { if (current) setShown(node); };
    (async () => {
      try {
        const { default: render } = await views[view]();
        show(await render({ params: JSON.parse(args), search: Object.fromEntries(new URLSearchParams(query)) }));
      } catch (e) {
        if (!current) return;
        if (e instanceof Redirect) router.replace(e.to);
        else if (e instanceof NotFound) show(<PageNotFound />);
        else if (e instanceof Forbidden) show(<AccessDenied />);
        else { console.error("[readroom] page failed to load", e); show(<Failed retry={() => { setShown(null); setAttempt((n) => n + 1); }} />); }
      }
    })();
    return () => { current = false; };
  }, [view, args, query, version, attempt, router]);

  // Links to a heading or source only work once that part of the page exists.
  const ready = shown !== null;
  useEffect(() => { if (ready && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); }, [ready]);
  // The built copy ignores the query, so it would show the wrong page of results.
  return shown ?? (query ? <Loading /> : children);
}
