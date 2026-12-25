"use client";
import { createToken, revokeToken } from "@/server/actions/tokens";
import { ActionForm, Submit, TextField } from "./action-form";

export function TokenManager({ tokens }: { tokens: { id: number; name: string; detail: string }[] }) {
  return <>
    {tokens.length > 0 && <ul className="mb-5">{tokens.map((t) => (
      <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline py-3"><span><strong className="font-semibold text-ink">{t.name}</strong><br /><span className="text-[0.9rem] text-muted">{t.detail}</span></span>
        <ActionForm action={revokeToken} confirm={`Revoke “${t.name}”? Anything using it will stop working.`}><input type="hidden" name="id" value={t.id} /><Submit className="btn btn-quiet btn-small">Revoke</Submit></ActionForm></li>))}</ul>}
    <ActionForm action={createToken} className="flex max-w-[34rem] flex-wrap items-end gap-3 [&>div]:grow [&>p]:basis-full [&>p]:[overflow-wrap:anywhere]">
      <TextField name="name" label="New token name" required maxLength={60} placeholder="Research agent" /><Submit>Create token</Submit>
    </ActionForm>
  </>;
}
