import { Check } from "lucide-react";

const FIELDS = [
  { label: "To", value: "priya@example.com" },
  { label: "Subject", value: "Our call this week" },
  {
    label: "Body",
    value:
      "Hi Priya, could we move today's 3 pm call to Thursday at the same time? If that works, I'll update the invite. Alex",
  },
] as const;

export function PreviewApproval() {
  return (
    <div className="border-border bg-card h-fit overflow-hidden rounded-xl border">
      <div className="p-4 md:p-5">
        <p className="text-signal text-sm font-medium">Needs your OK</p>
        <p className="mt-1 leading-snug font-semibold">
          Gmail: send email to Priya about moving the call
        </p>
        <div className="mt-4 space-y-2 text-sm">
          {FIELDS.map(({ label, value }) => (
            <div key={label} className="grid gap-x-4 sm:grid-cols-[4rem_1fr]">
              <p className="text-muted-foreground">{label}</p>
              <p className="break-words">{value}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="border-border flex gap-2 border-t p-3 text-sm font-medium">
        <span className="bg-primary text-primary-foreground flex h-10 items-center gap-2 rounded-md px-5">
          <Check className="size-4" />
          Approve
        </span>
        <span className="flex h-10 items-center px-5">Skip</span>
      </div>
    </div>
  );
}
