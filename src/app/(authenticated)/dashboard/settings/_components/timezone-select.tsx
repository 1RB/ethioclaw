"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "~/lib/utils";
import { formatTimezone, TIMEZONE_GROUPS } from "./timezone-options";

interface TimezoneSelectProps extends Omit<
  React.ComponentProps<"select">,
  "value" | "children"
> {
  value: string;
}

/**
 * A native select on purpose: with several hundred options it opens instantly,
 * supports typing to jump, and uses the system picker on phones.
 */
export function TimezoneSelect({
  value,
  className,
  ...props
}: TimezoneSelectProps) {
  const isListed = TIMEZONE_GROUPS.some((group) =>
    group.timezones.some((timezone) => timezone.value === value),
  );

  return (
    <div className="relative w-full min-w-0">
      <select
        value={value}
        className={cn(
          "border-input dark:bg-input/30 [&_option]:bg-popover [&_option]:text-popover-foreground [&_optgroup]:bg-popover [&_optgroup]:text-popover-foreground focus-visible:border-ring focus-visible:ring-ring/50 rounded-control pointer-fine:text-row h-11 w-full min-w-0 appearance-none truncate border bg-transparent pr-9 pl-3 text-base transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {!isListed && value !== "UTC" && (
          <option value={value}>{formatTimezone(value)}</option>
        )}
        <option value="UTC">UTC</option>
        {TIMEZONE_GROUPS.map((group) => (
          <optgroup key={group.region} label={group.region}>
            {group.timezones.map((timezone) => (
              <option key={timezone.value} value={timezone.value}>
                {timezone.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 opacity-50" />
    </div>
  );
}
