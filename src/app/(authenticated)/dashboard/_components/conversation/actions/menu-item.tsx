import {
  Copy,
  Download,
  History,
  ListChecks,
  type LucideIcon,
  MessageCircleReply,
  Pencil,
  Reply,
  RotateCw,
  ScrollText,
  TextSelect,
  Trash2,
  Undo2,
} from "lucide-react";
import { cn } from "~/lib/utils";
import type { ThreadItem } from "../contract";
import type { MenuAction } from "./get-menu-actions";

const ITEMS: Record<MenuAction, { label: string; icon: LucideIcon }> = {
  answer: { label: "Answer this", icon: MessageCircleReply },
  resend: { label: "Send again", icon: RotateCw },
  reply: { label: "Reply", icon: Reply },
  copy: { label: "Copy", icon: Copy },
  download: { label: "Download", icon: Download },
  edit: { label: "Edit", icon: Pencil },
  text: { label: "Select text", icon: TextSelect },
  request: { label: "Show full request", icon: ScrollText },
  versions: { label: "Show edits", icon: History },
  steps: { label: "What I did", icon: ListChecks },
  retry: { label: "Try again", icon: RotateCw },
  unsend: { label: "Unsend", icon: Undo2 },
  delete: { label: "Delete", icon: Trash2 },
  discard: { label: "Delete", icon: Trash2 },
};

const DESTRUCTIVE: MenuAction[] = ["unsend", "delete", "discard"];

interface MenuItemProps {
  action: MenuAction;
  retry: ThreadItem["retry"];
  onSelect: () => void;
}

export function MenuItem({ action, retry, onSelect }: MenuItemProps) {
  const { label, icon: Icon } = ITEMS[action];

  return (
    <button
      type="button"
      data-menu-item
      onClick={onSelect}
      className={cn(
        "text-row hover:bg-accent focus-visible:bg-accent active:bg-accent flex h-11 w-full shrink-0 items-center justify-between gap-6 px-4 text-left transition-colors duration-100 outline-none pointer-fine:h-9",
        DESTRUCTIVE.includes(action) && "text-destructive",
      )}
    >
      {action === "retry" && retry === "continue" ? "Keep going" : label}
      <Icon aria-hidden className="size-4.5 shrink-0" />
    </button>
  );
}
