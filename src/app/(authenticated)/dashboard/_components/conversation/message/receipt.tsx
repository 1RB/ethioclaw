import { Check, X } from "lucide-react";

interface ReceiptProps {
  text: string;
  isFailed: boolean;
}

/** One line for something that was changed without asking first. */
export function Receipt({ text, isFailed }: ReceiptProps) {
  const Icon = isFailed ? X : Check;
  return (
    <p className="text-muted-foreground text-detail flex max-w-[40rem] items-start gap-1.5 px-1 py-0.5">
      <Icon className="mt-0.5 size-3.5 shrink-0" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}
