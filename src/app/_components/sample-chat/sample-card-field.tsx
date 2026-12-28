import type { ReactNode } from "react";

interface SampleCardFieldProps {
  label: string;
  children: ReactNode;
}

export function SampleCardField({ label, children }: SampleCardFieldProps) {
  return (
    <div className="grid grid-cols-[4.5em_minmax(0,1fr)] gap-x-[0.75em] leading-[1.4]">
      <dt className="text-muted-foreground">
        <span className="text-[0.8125em]">{label}</span>
      </dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
