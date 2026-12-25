import { Live } from "@/components/live";
import view from "@/views/datasets";
import { prerender } from "../prerender";

export const metadata = { title: "Datasets", description: "Download every published AI Readroom article." };
export default async function Page() { return <Live view="datasets">{await prerender(view)}</Live>; }
