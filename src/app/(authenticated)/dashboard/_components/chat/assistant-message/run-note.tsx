import type { RunStatus } from "../get-run-status";
import { ThinkingIndicator } from "./thinking-indicator";

/** Says when a stored reply isn't the whole answer. */
export function RunNote({ status }: { status: RunStatus | undefined }) {
  if (status === "running") return <ThinkingIndicator />;
  if (status !== "stopped" && status !== "failed") return null;
  return (
    <p className="text-muted-foreground text-sm">
      {status === "stopped"
        ? "Stopped before it finished."
        : "Something went wrong before this finished."}
    </p>
  );
}
