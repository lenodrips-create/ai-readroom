"use client";
import { useState, useTransition } from "react";
import { rateArticle } from "@/server/actions/articles";

const words = ["Poor", "Fair", "Good", "Very good", "Excellent"];
export function Rating({ articleId, slug, mine }: { articleId: string; slug: string; mine: number | null }) {
  const [score, setScore] = useState(mine);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const rate = (n: number) => start(async () => {
    const before = score;
    setScore(n);
    const r = await rateArticle(articleId, slug, n);
    if (!r?.ok) setScore(before);
    setMessage(r?.message ?? "");
  });
  return (
    <fieldset disabled={pending}>
      <legend className="mb-2 text-muted">{score ? `Your rating: ${words[score - 1]}` : "Rate this article's quality"}</legend>
      <div className="flex">
        {words.map((w, i) => (
          <button key={w} type="button" aria-pressed={score === i + 1} aria-label={`${i + 1} of 5, ${w}`} title={w} onClick={() => rate(i + 1)}
            className={`-ml-px size-11 border first:ml-0 ${score !== null && i < score ? "border-ink bg-ink text-white" : "border-[#8c9095] hover:bg-wash"}`}>{i + 1}</button>
        ))}
      </div>
      <p role="status" className="mt-1.5 text-[0.9rem] text-muted">{message}</p>
    </fieldset>
  );
}
