"use client";

import { createContext, useContext } from "react";

export interface Shell {
  /** Info or a page is over the thread, so nothing in it counts as read. */
  isThreadCovered: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  openInfo: () => void;
  /** Back to the thread, from any page. */
  closeAll: () => void;
  /** Back to the page in the address, if it is being left. */
  showPage: () => void;
  /** One screen up, as the back arrow does. */
  goBack: () => void;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell needs AppShell around it");
  return shell;
}
