"use client";

import { createContext, useContext } from "react";
import type { DoorPath } from "./screens";

export interface Shell {
  /**
   * A door or a page is over the thread, so nothing in it counts as read. Never
   * on wide screens, where they open beside it.
   */
  isThreadCovered: boolean;
  /** The door that can be seen itself, with no page or search over it. */
  openedDoor: DoorPath | null;
  /** See `getDailyCheck`. */
  dailyCheck: string | null;
  /** `rowId` is a row in it that opens too, see `useOpenRow`. */
  openDoor: (door: DoorPath, rowId?: string) => void;
  /** Back to the thread, from any page. */
  closeAll: () => void;
  /** One screen up, as the back arrow does. */
  goBack: () => void;
}

export const ShellContext = createContext<Shell | null>(null);

export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell needs AppShell around it");
  return shell;
}
