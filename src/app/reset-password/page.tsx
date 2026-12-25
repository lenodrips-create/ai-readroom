import { Live } from "@/components/live";

export const metadata = { title: "Choose a new password", robots: { index: false } };
export default function Page() { return <Live view="reset-password" />; }
