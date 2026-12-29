import { Blocks, Globe, SquareTerminal, type LucideIcon } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import type { AppRef } from "~/server/api/routers/trustclaw/agent/approvals/describe-app";

const ICONS: Record<string, LucideIcon> = {
  Browser: Globe,
  "Code sandbox": SquareTerminal,
};

interface AppIconProps {
  app: AppRef;
  size?: number;
}

export function AppIcon({ app, size = 18 }: AppIconProps) {
  const slug = app.logo && /([^/]+)\.svg$/.exec(app.logo)?.[1];
  if (slug) {
    return (
      <LogoImage
        slug={slug}
        width={size}
        height={size}
        className="shrink-0 object-contain"
        style={{ width: size, height: size }}
      />
    );
  }
  const Icon = ICONS[app.name] ?? Blocks;
  return (
    <Icon
      aria-hidden
      className="text-muted-foreground shrink-0"
      style={{ width: size, height: size }}
    />
  );
}
