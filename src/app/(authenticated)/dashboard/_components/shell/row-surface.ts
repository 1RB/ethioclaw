/** What answers the pointer on a line of a door. The words stay on the edge of the text. */
export const ROW_HOVER =
  "transition-colors pointer-fine:hover:bg-foreground/[0.04]";

/** For a line that is one button or link. */
export const ROW_SURFACE = `${ROW_HOVER} focus-visible:ring-ring rounded-panel text-row -mx-3 flex min-h-13 w-[calc(100%+1.5rem)] items-center gap-3 px-3 py-2 text-left outline-none focus-visible:ring-2`;
