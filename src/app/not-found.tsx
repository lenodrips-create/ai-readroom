import Link from "next/link";
import { SearchBox } from "@/components/search-box";
import { PageTitle } from "@/components/ui";

export default function NotFound() {
  return <><PageTitle intro="The address may be wrong, or the page may have been removed.">Page not found</PageTitle><SearchBox /><p className="mt-5"><Link href="/articles">Browse all articles</Link></p></>;
}
