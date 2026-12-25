import type { ReactNode } from "react";

/** Main column with an optional right rail, which moves below the content on smaller screens. */
export function Columns({ children, rail }: { children: ReactNode; rail: ReactNode }) {
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 xl:pr-11">{children}</div>
      <aside className="mt-12 border-line xl:mt-0 xl:border-l xl:pl-[1.9rem]">{rail}</aside>
    </div>
  );
}
