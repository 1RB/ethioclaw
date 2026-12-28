import { Check, X } from "lucide-react";

const MAX_SHOWN = 3;

export interface DoneStep {
  text: string;
  isFailed: boolean;
}

/** What was changed on the pages, the last few of it. */
export function DoneList({ done }: { done: DoneStep[] }) {
  const hidden = done.length - MAX_SHOWN;
  return (
    <ul className="space-y-1">
      {hidden > 0 && <li className="pl-5.5">{hidden} more before that</li>}
      {done.slice(-MAX_SHOWN).map(({ text, isFailed }, i) => {
        const Icon = isFailed ? X : Check;
        return (
          <li key={i} className="flex items-start gap-1.5">
            <Icon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 break-words">{text}</span>
          </li>
        );
      })}
    </ul>
  );
}
