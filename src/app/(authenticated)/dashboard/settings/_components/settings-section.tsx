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
    <section className="py-6 first:pt-0 @3xl:grid @3xl:grid-cols-[16rem_minmax(0,1fr)] @3xl:gap-x-12 @3xl:py-8">
      <div>
        <h2 className="text-section">{title}</h2>
        <p className="text-muted-foreground text-detail mt-0.5 mb-3 max-w-prose">
          {description}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
