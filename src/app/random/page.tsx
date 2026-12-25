import { Live } from "@/components/live";

export const metadata = { title: "Random article", robots: { index: false } };
export default function Page() { return <Live view="random" />; }
