import { Live } from "@/components/live";
import view from "@/views/a-z";
import { prerender } from "../../prerender";

export const metadata = { title: "A–Z index" };
export default async function Page() { return <Live view="a-z">{await prerender(view)}</Live>; }
