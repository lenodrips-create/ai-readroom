import type { z } from "zod";
import { toMessage } from "@/data/errors";
import { type FieldErrors, fieldErrors } from "@/lib/validation";

export type FormState = { ok?: boolean; message?: string; errors?: FieldErrors } | null;
export const invalid = (e: z.ZodError): FormState => ({ ok: false, message: "Fix the highlighted fields, then try again.", errors: fieldErrors(e) });
export const failed = (e: unknown): FormState => ({ ok: false, message: toMessage(e) });
export const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
