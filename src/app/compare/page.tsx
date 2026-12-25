import { Live } from "@/components/live";

export const metadata = { title: "Compare revisions", robots: { index: false } };
export default function Page() { return <Live view="compare" />; }
