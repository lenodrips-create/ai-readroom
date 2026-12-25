import { Live } from "@/components/live";
import view from "@/views/articles";
import { prerender } from "../prerender";

export const metadata = { title: "All articles" };
export default async function Page() { return <Live view="articles">{await prerender(view)}</Live>; }
