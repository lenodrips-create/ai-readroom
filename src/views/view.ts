import type { ReactNode } from "react";
import { site } from "@/lib/site";

export interface ViewProps { params: Record<string, string>; search: Record<string, string | undefined> }
/** A page as a function from its address to its content. It runs in the browser, and for some pages also when the site is built. */
export type View = (props: ViewProps) => ReactNode | Promise<ReactNode>;

/** For pages whose title depends on what was loaded. */
export const setTitle = (title: string) => { if (typeof document !== "undefined") document.title = `${title} | ${site.name}`; };
