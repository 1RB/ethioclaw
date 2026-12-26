"use client";

import type { DoorPath } from "./shell/screens";
import { useShell } from "./shell/shell-context";

/** A door stays mounted while it is closed. Then it has nothing to ask for. */
export function useIsShown(door: DoorPath): boolean {
  return useShell().openedDoor === door;
}
