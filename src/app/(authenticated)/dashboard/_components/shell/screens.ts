export const THREAD_PATH = "/dashboard";
/** What the day brings. */
export const TODAY_PATH = "/dashboard/today";
/** The assistant itself: how it is, what it knows and what it can use. */
export const SETTINGS_PATH = "/dashboard/settings";

/** The two doors of the thread. Every other page is behind one of them. */
export type DoorPath = typeof TODAY_PATH | typeof SETTINGS_PATH;

/** What the assistant did belongs to the day, everything else to itself. */
const BEHIND_TODAY = ["/dashboard/activity"];

/** 0 is the thread, 1 is a door, 2 is a page behind it. */
export type ScreenDepth = 0 | 1 | 2;

export function getDepth(pathname: string): ScreenDepth {
  if (pathname === THREAD_PATH) return 0;
  return pathname === TODAY_PATH || pathname === SETTINGS_PATH ? 1 : 2;
}

/** The open door, or the one that the page is behind. */
export function getDoor(pathname: string): DoorPath | null {
  if (pathname === THREAD_PATH) return null;
  return pathname === TODAY_PATH || BEHIND_TODAY.includes(pathname)
    ? TODAY_PATH
    : SETTINGS_PATH;
}

/** Where the back arrow of a screen leads. */
export function getParentPath(pathname: string): string {
  return getDepth(pathname) === 2
    ? (getDoor(pathname) ?? THREAD_PATH)
    : THREAD_PATH;
}
