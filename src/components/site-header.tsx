import Link from "next/link";
import { signOut } from "@/server/actions/account";
import { site } from "@/lib/site";
import type { Category } from "@/lib/types";
import { canModerate, isAdmin, type Viewer } from "@/server/viewer";
import { Logo } from "./logo";
import { MenuDetails } from "./menu-details";
import { SideNav } from "./nav";

const item = "block w-full px-4 py-2 text-left text-ink hover:bg-wash hover:no-underline";

export function SiteHeader({ viewer, categories }: { viewer: Viewer | null; categories: Category[] }) {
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
              <form action={signOut} className="border-t border-hairline"><button className={item}>Sign out</button></form>
            </MenuDetails>
          ) : <Link href="/login" className="hidden text-ink lg:block">Sign in</Link>}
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
                  <form action={signOut}><button className="btn btn-quiet">Sign out</button></form>
                </> : <Link href="/login" className="btn btn-quiet">Sign in</Link>}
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
