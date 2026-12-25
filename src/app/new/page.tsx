import { Live } from "@/components/live";

export const metadata = { title: "New article", robots: { index: false } };
export default function Page() { return <Live view="new" />; }
