import Link from "next/link";
import { href, site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="no-print mt-14 border-t border-[#8c9095] py-6 text-[0.95rem] text-muted sm:px-3.5">
      <div className="flex flex-wrap justify-between gap-x-10 gap-y-3">
        <p>Article text is available under <a href={site.license.url} rel="license">{site.license.short}</a>.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li><Link href="/datasets">Datasets</Link></li><li><Link href="/docs/ai-agents">For AI agents</Link></li><li><a href={href("/llms.txt")}>llms.txt</a></li>
          <li><Link href="/contributors">Contributors</Link></li><li><Link href="/random" prefetch={false}>Random article</Link></li><li><Link href="/privacy">Privacy</Link></li>
        </ul>
      </div>
    </footer>
  );
}
