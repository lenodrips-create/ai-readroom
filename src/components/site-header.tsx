"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "@/actions/account";
import { site } from "@/lib/site";
import type { Category } from "@/lib/types";
import { setNavigate } from "@/data/store";
import { canModerate, getViewer, isAdmin } from "@/data/viewer";
import { Logo } from "./logo";
import { MenuDetails } from "./menu-details";
import { SideNav } from "./nav";
import { useData } from "./use-data";

const item = "block w-full px-4 py-2 text-left text-ink hover:bg-wash hover:no-underline";

export function SiteHeader({ categories }: { categories: Category[] }) {
  const router = useRouter();
  useEffect(() => setNavigate((path) => router.push(path)), [router]);
  // Undefined until the browser knows whether someone is signed in.
  const viewer = useData(getViewer, undefined);
  const signIn = viewer === null ? "" : "invisible";
  return (
    <header className="no-print relative border-b border-[#8c9095]">
      <div className="flex min-h-[4.25rem] items-center justify-between gap-4 sm:min-h-[5.25rem] sm:px-3.5">
        <Logo />
        <div className="flex items-center gap-4 text-[1.1rem] lg:gap-8">
          <Link href="/articles" className="hidden text-ink lg:block">Browse</Link>
          <a href={site.githubUrl} className="hidden text-ink lg:block">GitHub</a>
          {viewer && <Link href="/new" className="hidden text-ink lg:block">Publish</Link>}
          {viewer ? (
            <MenuDetails label={viewer.displayName} className="hidden lg:block" align="right">
              <Link className={item} href={`/contributors/${viewer.username}`}>Your profile</Link>
              <Link className={item} href="/account">Account and drafts</Link>
              {canModerate(viewer) && !isAdmin(viewer) && <Link className={item} href="/moderation">Moderation</Link>}
              <button className={`${item} border-t border-hairline`} onClick={signOut}>Sign out</button>
            </MenuDetails>
          ) : <Link href="/login" className={`hidden text-ink lg:block ${signIn}`}>Sign in</Link>}
          <Link href="/donate" className="btn hidden px-4 text-[1.1rem] sm:inline-flex">Donate</Link>
          <MenuDetails label="Menu" className="lg:hidden" wide>
            <div className="grid gap-x-8 px-4 py-4 sm:grid-cols-2">
              <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-line pb-4 sm:col-span-2">
                <Link href="/articles" className="btn btn-quiet">Browse</Link>
                <a href={site.githubUrl} className="btn btn-quiet">GitHub</a>
                {viewer ? <>
                  <Link href="/new" className="btn btn-quiet">Publish</Link>
                  <Link href="/account" className="btn btn-quiet">Account and drafts</Link>
                  {canModerate(viewer) && !isAdmin(viewer) && <Link href="/moderation" className="btn btn-quiet">Moderation</Link>}
                  <button className="btn btn-quiet" onClick={signOut}>Sign out</button>
                </> : <Link href="/login" className={`btn btn-quiet ${signIn}`}>Sign in</Link>}
                <Link href="/donate" className="btn sm:hidden">Donate</Link>
              </div>
              <div className="sm:col-span-2 sm:[&_nav]:grid sm:[&_nav]:grid-cols-2 sm:[&_nav]:gap-x-8"><SideNav categories={categories} /></div>
            </div>
          </MenuDetails>
        </div>
      </div>
    </header>
  );
}
