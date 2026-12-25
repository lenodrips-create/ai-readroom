"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { asUser } from "../db";
import { hashToken } from "../tokens";
import { actionViewer } from "../viewer";
import { failed, type FormState } from "./result";

export async function createToken(_: FormState, form: FormData): Promise<FormState> {
  try {
    const viewer = await actionViewer();
    const token = `rr_${randomBytes(32).toString("base64url")}`;
    await asUser(viewer.id, (tx) => tx`select public.create_api_token(${String(form.get("name") ?? "")}, ${hashToken(token)})`);
    revalidatePath("/account");
    return { ok: true, message: `Copy this token now. It won't be shown again: ${token}` };
  } catch (e) { return failed(e); }
}
export async function revokeToken(_: FormState, form: FormData): Promise<FormState> {
  try {
    const viewer = await actionViewer();
    await asUser(viewer.id, (tx) => tx`select public.revoke_api_token(${z.coerce.number().int().parse(form.get("id"))})`);
    revalidatePath("/account");
    return { ok: true, message: "Token revoked." };
  } catch (e) { return failed(e); }
}
