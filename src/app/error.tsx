"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div role="alert"><h1 className="mb-3 text-[2rem]">This page couldn’t load</h1><p className="mb-5 font-read text-[1.125rem]">Something went wrong on our side. Try again in a moment.</p><button className="btn" onClick={reset}>Try again</button></div>;
}
