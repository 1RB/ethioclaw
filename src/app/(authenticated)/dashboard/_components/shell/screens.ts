export const THREAD_PATH = "/dashboard";
export const INFO_PATH = "/dashboard/info";

/** 0 is the thread, 1 is Info, 2 is everything reached from Info. */
export type ScreenDepth = 0 | 1 | 2;

export function getDepth(pathname: string): ScreenDepth {
  if (pathname === THREAD_PATH) return 0;
  return pathname === INFO_PATH ? 1 : 2;
}

/** Where the back arrow of a screen leads. */
export function getParentPath(pathname: string): string {
  return getDepth(pathname) === 2 ? INFO_PATH : THREAD_PATH;
}
