import { Live } from "@/components/live";

export const metadata = { title: "Revision history", robots: { index: false } };
export default function Page() { return <Live view="history" />; }
