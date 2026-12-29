import { Lock } from "lucide-react";
import type { AppRef } from "~/server/api/routers/trustclaw/agent/approvals/describe-app";
import { AppIcon } from "./app-icon";

interface ApprovalHeaderProps {
  app: AppRef;
  title: string;
  isEdited: boolean;
  /** Where something private goes. It says more than the app's name. */
  site?: string;
}

export function ApprovalHeader({
  app,
  title,
  isEdited,
  site,
}: ApprovalHeaderProps) {
  return (
    <header>
      <p className="text-muted-foreground text-detail flex items-center gap-1.5">
        {site ? (
          <Lock aria-hidden className="size-4 shrink-0" />
        ) : (
          <AppIcon app={app} />
        )}
        <span className={site ? "min-w-0 break-words" : "truncate"}>
          {site ?? app.name}
        </span>
        {isEdited && (
          <span className="shrink-0">
            <span aria-hidden>· </span>Edited by you
          </span>
        )}
      </p>
      <h3 className="text-card-title mt-2 tracking-normal text-pretty break-words">
        {title}
      </h3>
    </header>
  );
}
