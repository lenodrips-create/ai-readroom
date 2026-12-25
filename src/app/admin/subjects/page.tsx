import { Live } from "@/components/live";

export const metadata = { title: "Administration", robots: { index: false } };
export default function Page() { return <Live view="admin/subjects" />; }
