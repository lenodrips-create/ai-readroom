"use client";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

/** A <details> menu that also closes on navigation, Escape and outside clicks. Opens without JavaScript. */
export function MenuDetails({ label, children, className = "", wide = false, align = "left" }: { label: string; children: ReactNode; className?: string; wide?: boolean; align?: "left" | "right" }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") { el.open = false; el.querySelector("summary")?.focus(); } }
      else if (!el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  return (
    <details ref={ref} className={`${wide ? "" : "relative"} ${className}`}>
      <summary className={`list-none [&::-webkit-details-marker]:hidden ${wide ? "btn btn-quiet" : "max-w-44 truncate py-2 text-ink hover:underline"}`}>{label}</summary>
      <div className={`absolute z-20 border border-[#8c9095] bg-white text-base ${wide ? "inset-x-0 top-full" : `top-full mt-2 w-56 py-1 ${align === "right" ? "right-0" : "left-0"}`}`}>{children}</div>
    </details>
  );
}
