import type { ReactNode } from "react";
import { AdminTabs } from "@/components/admin-tabs";
import { PageTitle } from "@/components/ui";
import { requireAdmin, type Viewer } from "@/data/viewer";
import type { View, ViewProps } from "../view";

/** Wraps an admin page. Hiding the page is a courtesy: the database refuses these reads and changes to anyone else. */
export const adminView = (path: string, content: (props: ViewProps & { viewer: Viewer }) => Promise<ReactNode>): View => async function AdminView(props) {
  const viewer = await requireAdmin(path);
  return <><PageTitle>Administration</PageTitle><AdminTabs />{await content({ ...props, viewer })}</>;
};
