"use client";

import Link from "next/link";
import {
  AtSign,
  AudioLines,
  Blocks,
  CalendarClock,
  Camera,
  ChevronRight,
  Image as ImageIcon,
  LayoutGrid,
  LayoutPanelTop,
} from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";

const LINKS = [
  { href: "/dashboard/info/panels", label: "Panels", icon: LayoutPanelTop },
  { href: "/dashboard/automations", label: "Automations", icon: CalendarClock },
  { href: "/dashboard/toolkits", label: "Apps", icon: Blocks },
  { href: "/dashboard/info", label: "Everything else", icon: LayoutGrid },
];

export type MoreAction = "photos" | "camera" | "talk" | "mention";

interface MoreMenuProps {
  pinned: RouterOutputs["assistant"]["listPanels"];
  canTalk: boolean;
  onPick: (action: MoreAction) => void;
  onLeave: () => void;
}

/** What is behind the +: things to add, and the rest of the app within reach of a thumb. */
export function MoreMenu({ pinned, canTalk, onPick, onLeave }: MoreMenuProps) {
  const tools = [
    { action: "photos", label: "Photos", icon: ImageIcon },
    { action: "camera", label: "Camera", icon: Camera },
    ...(canTalk
      ? [{ action: "talk", label: "Talk", icon: AudioLines } as const]
      : []),
    { action: "mention", label: "Mention", icon: AtSign },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {tools.map(({ action, label, icon: Icon }) => (
          <button
            key={action}
            type="button"
            onClick={() => onPick(action)}
            className={`press bg-muted hover:bg-accent focus-visible:ring-ring text-detail rounded-panel flex h-20 min-w-0 flex-1 flex-col items-center justify-center gap-2 outline-none focus-visible:ring-2 ${action === "camera" ? "pointer-fine:hidden" : ""}`}
          >
            <Icon aria-hidden className="size-5.5" />
            {label}
          </button>
        ))}
      </div>

      {pinned.length > 0 && (
        <ul
          aria-label="Pinned panels"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
        >
          {pinned.map(({ id, title, emoji }) => (
            <li key={id} className="shrink-0">
              <Link
                href={`/dashboard/info/panels#panel-${id}`}
                onClick={onLeave}
                className="press border-border hover:bg-accent focus-visible:ring-ring text-row flex h-11 max-w-56 items-center gap-2 rounded-full border px-4 outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                {emoji && <span aria-hidden>{emoji}</span>}
                <span className="truncate">{title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <nav aria-label="More" className="bg-muted rounded-panel overflow-hidden">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onLeave}
            className="text-row border-border hover:bg-accent active:bg-accent focus-visible:ring-ring flex h-13 items-center gap-3 border-b px-4 transition-colors duration-100 outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-inset"
          >
            <Icon aria-hidden className="text-muted-foreground size-5" />
            <span className="flex-1">{label}</span>
            <ChevronRight
              aria-hidden
              className="text-muted-foreground size-4"
            />
          </Link>
        ))}
      </nav>
    </div>
  );
}
