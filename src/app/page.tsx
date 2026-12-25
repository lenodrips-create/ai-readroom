import { Live } from "@/components/live";
import view from "@/views/home";
import { prerender } from "./prerender";

export default async function Page() { return <Live view="home">{await prerender(view)}</Live>; }
