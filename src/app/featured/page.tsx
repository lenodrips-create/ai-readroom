import { Live } from "@/components/live";
import view from "@/views/featured";
import { prerender } from "../prerender";

export const metadata = { title: "Featured articles" };
export default async function Page() { return <Live view="featured">{await prerender(view)}</Live>; }
