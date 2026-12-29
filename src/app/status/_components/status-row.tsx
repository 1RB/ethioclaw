import {
  CircleCheck,
  CircleMinus,
  CircleX,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { ServiceStatus } from "~/lib/system-status";
import { cn } from "~/lib/utils";

const STATES: Record<
  ServiceStatus["status"],
  { label: string; icon: LucideIcon }
> = {
  ok: { label: "Working", icon: CircleCheck },
  degraded: { label: "Limited", icon: TriangleAlert },
  error: { label: "Down", icon: CircleX },
  unknown: { label: "Not set up", icon: CircleMinus },
};

interface StatusRowProps {
  name: string;
  description: string;
  service: ServiceStatus;
}

export function StatusRow({ name, description, service }: StatusRowProps) {
  const { label, icon: Icon } = STATES[service.status];

  return (
    <li className="flex items-start justify-between gap-6 py-5">
      <div className="min-w-0">
        <h2 className="text-name">{name}</h2>
        <p className="text-muted-foreground text-row mt-1">{description}</p>
      </div>
      <div className="text-row shrink-0 text-right">
        <p
          className={cn(
            "flex items-center justify-end gap-2 font-medium",
            service.status === "error" && "text-destructive",
            service.status === "unknown" && "text-muted-foreground",
          )}
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </p>
        {service.status !== "unknown" && (
          <p className="text-muted-foreground mt-1 tabular-nums">
            {service.message ?? `${service.latencyMs} ms`}
          </p>
        )}
      </div>
    </li>
  );
}
