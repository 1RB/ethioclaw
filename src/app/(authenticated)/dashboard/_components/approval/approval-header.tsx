import type { AppRef } from "~/server/api/routers/trustclaw/agent/approvals/describe-app";
import { AppIcon } from "./app-icon";

interface ApprovalHeaderProps {
  app: AppRef;
  title: string;
  isEdited: boolean;
}

export function ApprovalHeader({ app, title, isEdited }: ApprovalHeaderProps) {
  return (
    <header>
      <p className="text-muted-foreground text-detail flex items-center gap-2">
        <AppIcon app={app} />
        <span className="truncate">{app.name}</span>
        {/* The actions of the message come to this corner under a mouse */}
        {isEdited && (
          <span className="ml-auto shrink-0 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/bubble:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/bubble:opacity-0">
            Edited by you
          </span>
        )}
      </p>
      <h3 className="text-card-title mt-2 tracking-normal text-pretty break-words">
        {title}
      </h3>
    </header>
  );
}
