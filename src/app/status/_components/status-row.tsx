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
  degraded: { label: "Degraded", icon: TriangleAlert },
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
    <li className="flex items-center justify-between gap-6 py-5">
      <div className="min-w-0">
        <h2 className="text-base">{name}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </div>
      <div className="shrink-0 text-right text-sm">
        <p
          className={cn(
            "flex items-center justify-end gap-2 font-medium",
            service.status === "error" && "text-destructive",
            service.status === "unknown" && "text-muted-foreground",
          )}
        >
          <Icon className="size-4" />
          {label}
        </p>
        {service.status !== "unknown" && (
          <p className="text-muted-foreground mt-1 tabular-nums">
            {service.latencyMs} ms
          </p>
        )}
      </div>
    </li>
  );
}
