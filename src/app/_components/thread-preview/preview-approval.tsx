import { LogoImage } from "~/components/core/logo-image";

const FIELDS = [
  { label: "To", value: "priya@example.com" },
  { label: "Subject", value: "Our call this week" },
  {
    label: "Body",
    value:
      "Hi Priya, could we move today's 3 pm call to Thursday at the same time? Alex",
  },
] as const;

export function PreviewApproval() {
  return (
    <div className="border-border bg-card rounded-panel border p-4">
      <p className="text-muted-foreground text-detail flex items-center gap-2">
        <LogoImage slug="gmail" width={18} height={18} />
        Gmail
      </p>
      <p className="text-card-title mt-2">Email Priya about moving the call</p>
      <div className="text-row mt-3 space-y-2">
        {FIELDS.map(({ label, value }) => (
          <div key={label} className="grid grid-cols-[3.75rem_1fr] gap-x-3">
            <p className="text-muted-foreground text-detail pt-0.5">{label}</p>
            <p className="break-words">{value}</p>
          </div>
        ))}
      </div>
      <div className="text-row mt-4 flex gap-2 font-medium">
        <span className="bg-primary text-primary-foreground rounded-control flex h-11 flex-1 items-center justify-center">
          Send email
        </span>
        <span className="border-border rounded-control flex h-11 items-center border px-4">
          Edit
        </span>
        <span className="flex h-11 items-center px-2">Skip</span>
      </div>
    </div>
  );
}
