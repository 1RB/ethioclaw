"use client";

import { Check, Circle } from "lucide-react";
import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { Checkbox } from "~/components/ui/checkbox";
import { cn } from "~/lib/utils";

type ChecklistItems = Extract<PanelBlock, { type: "checklist" }>["items"];
export type ChecklistItem = ChecklistItems[number];

interface ChecklistBlockProps {
  items: ChecklistItems;
  onCheck?: (itemIndex: number, item: ChecklistItem) => void;
  disabled?: boolean;
}

export function ChecklistBlock({
  items,
  onCheck,
  disabled,
}: ChecklistBlockProps) {
  return (
    <ul>
      {items.map(({ text, done }, i) => {
        const label = (
          <span
            className={cn(
              "min-w-0 flex-1 break-words transition-colors",
              done && "text-muted-foreground line-through",
            )}
          >
            {text}
          </span>
        );

        return (
          <li key={`${i}-${text}`}>
            {onCheck ? (
              <label
                className={cn(
                  "hover:bg-accent rounded-control -mx-2 flex min-h-11 items-start gap-3 px-2 py-3 transition-colors pointer-fine:min-h-9 pointer-fine:py-2",
                  disabled ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                <Checkbox
                  className="mt-0.5"
                  checked={done}
                  disabled={disabled}
                  onCheckedChange={(checked) =>
                    onCheck(i, { text, done: checked === true })
                  }
                />
                {label}
              </label>
            ) : (
              <div className="flex items-start gap-3 py-1.5">
                {done ? (
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <Circle
                    aria-hidden
                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                  />
                )}
                <span className="sr-only">{done ? "Done:" : "Not done:"}</span>
                {label}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
