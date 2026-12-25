"use client";

import { createContext, useContext } from "react";

export interface Shell {
  /** Info or a page is open. On phones it covers the thread. */
  isPaneOpen: boolean;
  /** The thread can't be seen, so nothing in it counts as read. */
  isThreadCovered: boolean;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  openInfo: () => void;
  /** Back to the thread alone. Wide screens remember it. */
  closePane: () => void;
  /** One screen up, as the back arrow does. */
  goBack: () => void;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell needs AppShell around it");
  return shell;
}
