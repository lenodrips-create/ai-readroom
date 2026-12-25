"use client";
import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState("");
  return <button type="button" className="btn btn-quiet btn-small" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setDone("Copied"); } catch { setDone("Copy failed"); }
    setTimeout(() => setDone(""), 2000);
  }}><span aria-live="polite">{done || label}</span></button>;
}
