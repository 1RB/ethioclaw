export const BRIEF_ROW_ID = "brief-schedule";

/** The brief keeps one id, so its row stays open as it turns into a task. */
export function getTaskRowId({ id, kind }: { id: string; kind: string }) {
  return kind === "brief" ? BRIEF_ROW_ID : `task-${id}`;
}
