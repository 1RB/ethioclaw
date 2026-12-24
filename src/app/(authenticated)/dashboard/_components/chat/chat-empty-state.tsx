import { ArrowRight } from "lucide-react";
import { AgentMark } from "~/components/core/agent-mark";

const STARTERS = [
  "Catch me up on the email I got today",
  "What's on my calendar tomorrow?",
  "Remind me every weekday at 9 to plan my day",
  "Build a panel that tracks my habits this week",
];

interface ChatEmptyStateProps {
  onSend: (prompt: string) => void;
}

export function ChatEmptyState({ onSend }: ChatEmptyStateProps) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-[46rem] flex-col justify-end px-4 py-8 md:justify-center md:px-6">
        <AgentMark size={36} />
        <h2 className="mt-5 text-2xl">What can I take care of?</h2>
        <ul className="divide-border border-border mt-6 divide-y border-y">
          {STARTERS.map((prompt) => (
            <li key={prompt}>
              <button
                type="button"
                onClick={() => onSend(prompt)}
                className="group hover:text-foreground text-muted-foreground focus-visible:ring-ring flex min-h-12 w-full items-center justify-between gap-4 rounded-sm py-3 text-left text-base transition-colors outline-none focus-visible:ring-2"
              >
                {prompt}
                <ArrowRight className="size-4 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
