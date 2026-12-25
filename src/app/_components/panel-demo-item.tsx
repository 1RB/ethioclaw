import { Check } from "lucide-react";

interface PanelDemoItemProps {
  text: string;
  isDone: boolean;
  onToggle: () => void;
}

export function PanelDemoItem({ text, isDone, onToggle }: PanelDemoItemProps) {
  return (
    <li>
      <label className="group flex min-h-11 cursor-pointer items-center gap-[0.65em] py-[0.32em] leading-[1.25] tracking-[-0.02em]">
        <span className="relative size-[0.95em] shrink-0">
          <input
            type="checkbox"
            checked={isDone}
            onChange={onToggle}
            className="peer border-muted-foreground/70 checked:border-primary checked:bg-primary focus-visible:ring-ring absolute inset-0 size-full cursor-pointer appearance-none rounded-[0.22em] border text-[1em]! transition-colors duration-120 outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          />
          <Check
            aria-hidden
            strokeWidth={2.5}
            className="text-primary-foreground ease-spring-pop pointer-events-none absolute inset-[10%] size-[80%] scale-60 opacity-0 transition-[opacity,scale] duration-150 peer-checked:scale-100 peer-checked:opacity-100 peer-checked:duration-[440ms]"
          />
        </span>
        <span
          className={
            isDone
              ? "text-muted-foreground line-through decoration-[0.05em] transition-colors"
              : "transition-colors"
          }
        >
          {text}
        </span>
      </label>
    </li>
  );
}
