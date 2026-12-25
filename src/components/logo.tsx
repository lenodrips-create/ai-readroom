/* eslint-disable @next/next/no-img-element -- a small static SVG gains nothing from image optimisation */
import Link from "next/link";
import { href } from "@/lib/site";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-ink hover:no-underline sm:gap-3" aria-label="AI Readroom home">
      <img src={href("/logo.svg")} alt="" width={64} height={64} className="size-11 sm:size-16" />
      <span className="font-heading text-[1.4rem] font-bold tracking-[-0.03em] whitespace-nowrap sm:text-[2.45rem]">AI Readroom</span>
    </Link>
  );
}
