import { Row } from "../../_components/shell/row";

interface SettingsRowProps {
  id: string;
  title: string;
  /** How it is set now. */
  value?: string;
  description: string;
  children: React.ReactNode;
}

/** A setting that says how it is and opens in its place. */
export function SettingsRow({
  id,
  title,
  value,
  description,
  children,
}: SettingsRowProps) {
  return (
    <Row id={`setting-${id}`} title={title} value={value}>
      <p className="text-muted-foreground text-detail mb-3 max-w-prose">
        {description}
      </p>
      {children}
    </Row>
  );
}
