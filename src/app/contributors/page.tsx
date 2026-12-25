import { Live } from "@/components/live";
import view from "@/views/contributors";
import { prerender } from "../prerender";

export const metadata = { title: "Contributors" };
export default async function Page() { return <Live view="contributors">{await prerender(view)}</Live>; }
