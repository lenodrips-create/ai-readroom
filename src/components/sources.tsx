import type { Source } from "@/lib/types";

export function SourceList({ sources }: { sources: Source[] }) {
  return (
    <ol className="list-decimal space-y-2 pl-7 font-read text-[1.0625rem] [overflow-wrap:anywhere]">
      {sources.map((s, i) => {
        const href = s.doi ? `https://doi.org/${s.doi}` : s.url;
        const tail = [s.publisher, s.published].filter(Boolean).join(", ");
        return (
          <li key={i} id={`source-${i + 1}`} className="pl-1">
            {s.authors && `${s.authors.replace(/\.$/, "")}. `}
            {href ? <a href={href} rel="nofollow ugc noopener">{s.title}</a> : s.title}.
            {tail && ` ${tail}.`}{s.doi && <span className="text-muted"> doi:{s.doi}</span>}
          </li>
        );
      })}
    </ol>
  );
}
