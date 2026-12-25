import Link from "next/link";
import { PageTitle } from "@/components/ui";

export default function Forbidden() {
  return <><PageTitle intro="Your account doesn't have permission to open this page.">Access denied</PageTitle><Link href="/">Go to the homepage</Link></>;
}
