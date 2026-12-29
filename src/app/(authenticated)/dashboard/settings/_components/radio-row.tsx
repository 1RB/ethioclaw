import { Label } from "~/components/ui/label";
import { RadioGroupItem } from "~/components/ui/radio-group";

interface RadioRowProps {
  value: string;
  label: string;
  description: string;
}

/** One of a few choices, with what it means. */
export function RadioRow({ value, label, description }: RadioRowProps) {
  return (
    <Label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 leading-normal">
      <RadioGroupItem value={value} className="mt-0.5" />
      <span className="min-w-0">
        <span className="text-row block font-medium">{label}</span>
        <span className="text-muted-foreground text-row mt-0.5 block font-normal">
          {description}
        </span>
      </span>
    </Label>
  );
}
