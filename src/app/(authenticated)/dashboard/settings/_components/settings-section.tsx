interface SettingsSectionProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function SettingsSection({
  title,
  description,
  children,
}: SettingsSectionProps) {
  return (
    <section className="py-6 first:pt-0">
      <h2 className="text-section">{title}</h2>
      <p className="text-muted-foreground text-detail mt-0.5 mb-3 max-w-prose">
        {description}
      </p>
      {children}
    </section>
  );
}
