"use client";
import { useSyncExternalStore } from "react";
import { href } from "@/lib/site";
import { Live, Loading, PageNotFound, type ViewName } from "./live";

const routes: [RegExp, ViewName, string][] = [[/^wiki\/([a-z0-9-]+)$/, "article", "slug"], [/^categories\/([a-z0-9-]+)$/, "category", "slug"], [/^tags\/([a-z0-9-]+)$/, "tag", "slug"], [/^contributors\/([a-z0-9_-]+)$/, "contributor", "username"]];
const none = () => () => {};

/** Shown for any address without a built page. Articles, tags and members added since the last build load here. */
export function Fallback() {
  const address = useSyncExternalStore(none, () => location.pathname, () => null);
  if (address === null) return <Loading />;
  const path = address.slice(href("/").length).replace(/\/$/, "");
  for (const [pattern, view, key] of routes) {
    const value = pattern.exec(path)?.[1];
    if (value) return <Live key={path} view={view} params={{ [key]: value }} />;
  }
  return <PageNotFound />;
}
