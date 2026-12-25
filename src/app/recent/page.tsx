import { Live } from "@/components/live";
import view from "@/views/recent";
import { prerender } from "../prerender";

export const metadata = { title: "Recent changes" };
export default async function Page() { return <Live view="recent">{await prerender(view)}</Live>; }
