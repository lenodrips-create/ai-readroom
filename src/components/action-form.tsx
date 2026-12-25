"use client";
import { createContext, type ReactNode, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import type { FormState } from "@/server/actions/result";

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: null, pending: false });
type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** A form bound to a server action. It keeps what was typed when there is an error, and works without JavaScript. */
export function ActionForm({ action, children, className, hideOnSuccess = false, confirm: question }: { action: Action; children: ReactNode; className?: string; hideOnSuccess?: boolean; confirm?: string }) {
  const [state, dispatch, pending] = useActionState(action, null);
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state && !state.ok) status.current?.focus(); }, [state]);
  const message = state?.message && (
    <p ref={status} tabIndex={-1} role={state.ok ? "status" : "alert"} className={`mb-4 border-l-3 px-4 py-2.5 ${state.ok ? "border-good bg-[#eff6f1] text-good" : "border-bad bg-[#fbf0f0] text-bad"}`}>{state.message}</p>
  );
  if (state?.ok && hideOnSuccess) return message;
  return (
    <Ctx value={{ state, pending }}>
      <form action={dispatch} className={className} onSubmit={(e) => {
        e.preventDefault();
        if (question && !window.confirm(question)) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(data));
      }}>{message}{children}</form>
    </Ctx>
  );
}
export function Submit({ children, name, value, className = "btn" }: { children: ReactNode; name?: string; value?: string; className?: string }) {
  const { pending } = useContext(Ctx);
  return <button type="submit" name={name} value={value} disabled={pending} aria-busy={pending} className={className}>{children}</button>;
}
export function Field({ name, label, hint, children }: { name: string; label: string; hint?: ReactNode; children: (p: { id: string; name: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const error = useContext(Ctx).state?.errors?.[name];
  const id = `f-${name}`;
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children({ id, name, ...(error ? { "aria-invalid": true as const } : {}), ...(error || hint ? { "aria-describedby": `${id}-note` } : {}) })}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1.5 text-[0.9rem] ${error ? "text-bad" : "text-muted"}`}>{error ?? hint}</p>}
    </div>
  );
}
export function TextField({ name, label, hint, ...input }: { name: string; label: string; hint?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <Field name={name} label={label} hint={hint}>{(p) => <input {...input} {...p} className="field" />}</Field>;
}
export function TextArea({ name, label, hint, ...input }: { name: string; label: string; hint?: ReactNode } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Field name={name} label={label} hint={hint}>{(p) => <textarea {...input} {...p} className="field" />}</Field>;
}
export function SelectField({ name, label, hint, options, ...input }: { name: string; label: string; hint?: ReactNode; options: { value: string; label: string }[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <Field name={name} label={label} hint={hint}>{(p) => <select {...input} {...p} className="field">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>;
}
