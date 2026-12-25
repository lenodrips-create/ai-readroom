import { Live } from "@/components/live";
import view from "@/views/tags";
import { prerender } from "../prerender";

export const metadata = { title: "Tags" };
export default async function Page() { return <Live view="tags">{await prerender(view)}</Live>; }
