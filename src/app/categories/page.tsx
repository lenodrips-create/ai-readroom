import { Live } from "@/components/live";
import view from "@/views/categories";
import { prerender } from "../prerender";

export const metadata = { title: "Subjects" };
export default async function Page() { return <Live view="categories">{await prerender(view)}</Live>; }
