"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { suggest } from "@/data/articles";
import { articlePath, href } from "@/lib/site";

interface Suggestion { slug: string; title: string }

/** A search form that adds title suggestions. */
export function SearchBox({ defaultValue = "", hidden = {} }: { defaultValue?: string; hidden?: Record<string, string> }) {
  const [value, setValue] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const router = useRouter();

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2 || !open) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const found = await suggest(q);
        if (current) { setItems(found); setActive(-1); }
      } catch { /* Suggestions are optional; the form still works. */ }
    }, 150);
    return () => { current = false; clearTimeout(timer); };
  }, [value, open]);

  useEffect(() => {
    const focus = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault(); input.current?.focus();
    };
    document.addEventListener("keydown", focus);
    return () => document.removeEventListener("keydown", focus);
  }, []);

  const shown = open && value.trim().length >= 2 ? items : [];
  const go = (s: Suggestion) => { setOpen(false); router.push(articlePath(s.slug)); };
  return (
    <form action={href("/search")} role="search" className="relative" onSubmit={(e) => {
      e.preventDefault(); setOpen(false);
      router.push(`/search?${new URLSearchParams({ ...hidden, q: value.trim() })}`);
    }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 fill-none stroke-body stroke-[1.7]"><circle cx="11" cy="11" r="7.5" /><path d="m16.5 16.5 5 5" /></svg>
      <input ref={input} name="q" type="search" required maxLength={300} autoComplete="off" placeholder="Search the readroom" aria-label="Search the readroom"
        role="combobox" aria-expanded={shown.length > 0} aria-controls={id} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        className="field h-12 pl-[3.4rem] text-[1.15rem] [&::-webkit-search-cancel-button]:hidden" value={value}
        onChange={(e) => { setValue(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (!shown.length) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a + (e.key === "ArrowDown" ? 1 : a < 0 ? 0 : -1) + shown.length) % shown.length);
          } else if (e.key === "Enter" && active >= 0) { e.preventDefault(); go(shown[active]); }
        }} />
      {shown.length > 0 && (
        <ul id={id} role="listbox" aria-label="Matching articles" className="absolute inset-x-0 top-full z-10 -mt-px border border-[#7c8086] bg-white">
          {shown.map((s, i) => (
            <li key={s.slug} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); go(s); }}
              className={`cursor-pointer py-2.5 pr-4 pl-[3.4rem] text-link hover:bg-wash ${i === active ? "bg-wash underline" : ""}`}>{s.title}</li>
          ))}
        </ul>
      )}
    </form>
  );
}
