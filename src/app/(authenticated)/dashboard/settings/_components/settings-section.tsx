import { useId } from "react";
import { SettingsCard } from "./settings-card";

interface SettingsSectionProps {
  title: string;
  description?: string;
  /** For what inside is named by the title. */
  headingId?: string;
  children: React.ReactNode;
}

/** A part of a page of Settings that has more than one. */
export function SettingsSection({
  title,
  description,
  headingId,
  children,
}: SettingsSectionProps) {
  const ownId = useId();
  const id = headingId ?? ownId;

  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-section px-1">
        {title}
      </h2>
      {description && (
        <p className="text-muted-foreground text-detail mt-0.5 max-w-prose px-1">
          {description}
        </p>
      )}
      <div className="mt-3">
        <SettingsCard>{children}</SettingsCard>
      </div>
    </section>
  );
}
