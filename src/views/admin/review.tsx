import { reviewQueue } from "@/components/review-queue";
import { adminView } from "./frame";

export default adminView("/admin/review", ({ search }) => reviewQueue(search, "/admin/review"));
