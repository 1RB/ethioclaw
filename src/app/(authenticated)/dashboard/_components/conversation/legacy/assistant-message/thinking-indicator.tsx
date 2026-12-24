import { AgentMark } from "~/components/core/agent-mark";

export function ThinkingIndicator() {
  return (
    <div className="text-muted-foreground flex min-h-8 items-center gap-2 text-sm">
      <AgentMark size={16} working />
      Thinking…
    </div>
  );
}
