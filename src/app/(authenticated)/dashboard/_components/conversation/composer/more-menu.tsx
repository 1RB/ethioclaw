"use client";

import {
  AtSign,
  AudioLines,
  Blocks,
  Camera,
  ChevronRight,
  File,
  Image as ImageIcon,
  Settings,
  Sunrise,
} from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { SETTINGS_PATH, TODAY_PATH } from "../../shell/screens";
import { useShell } from "../../shell/shell-context";

const PLACES = [
  { path: TODAY_PATH, label: "Today", icon: Sunrise },
  { path: "/dashboard/toolkits", label: "Apps", icon: Blocks },
  { path: SETTINGS_PATH, label: "Settings", icon: Settings },
] as const;

export type MoreAction = "photos" | "camera" | "files" | "talk" | "mention";

interface MoreMenuProps {
  pinned: RouterOutputs["assistant"]["listPanels"];
  canTalk: boolean;
  onPick: (action: MoreAction) => void;
  onLeave: () => void;
}

/** What is behind the +: things to add, and where to go, within reach of a thumb. */
export function MoreMenu({ pinned, canTalk, onPick, onLeave }: MoreMenuProps) {
  const { openDoor, openPage } = useShell();
  const open = (path: (typeof PLACES)[number]["path"]) => {
    onLeave();
    if (path === TODAY_PATH || path === SETTINGS_PATH) openDoor(path);
    else openPage(path);
  };
  const tools = [
    { action: "photos", label: "Photos", icon: ImageIcon },
    { action: "camera", label: "Camera", icon: Camera },
    { action: "files", label: "Files", icon: File },
    ...(canTalk
      ? [{ action: "talk", label: "Talk", icon: AudioLines } as const]
      : []),
    { action: "mention", label: "Mention", icon: AtSign },
  ] as const;

  return (
    // Pressed with the keyboard up, it stays up
    <div
      className="flex flex-col gap-3"
      onMouseDown={(event) => event.preventDefault()}
    >
      <div className="flex flex-wrap gap-2">
        {tools.map(({ action, label, icon: Icon }) => (
          <button
            key={action}
            type="button"
            onClick={() => onPick(action)}
            className={cn(
              "press bg-muted hover:bg-accent focus-visible:ring-ring text-detail rounded-panel flex h-16 flex-1 basis-14 flex-col items-center justify-center gap-1.5 outline-none focus-visible:ring-2",
              // All five of them make two rows, of three and two
              canTalk && "pointer-coarse:basis-[30%]",
              action === "camera" && "pointer-fine:hidden",
            )}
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
              <button
                type="button"
                onClick={() => {
                  onLeave();
                  openDoor(TODAY_PATH, `panel-${id}`);
                }}
                className="press border-border hover:bg-accent focus-visible:ring-ring text-row flex h-11 max-w-[min(14rem,80vw)] items-center gap-2 rounded-full border px-4 outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                {emoji && <span aria-hidden>{emoji}</span>}
                <span className="truncate">{title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <nav
        aria-label="More"
        className="bg-muted rounded-panel @container overflow-hidden"
      >
        {PLACES.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            type="button"
            onClick={() => open(path)}
            className="text-row border-border hover:bg-accent active:bg-accent focus-visible:ring-ring flex min-h-13 w-full items-center gap-3 border-b px-4 text-left transition-colors duration-100 outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-inset"
          >
            <Icon
              aria-hidden
              className="text-muted-foreground size-5 shrink-0 @max-[9rem]:hidden"
            />
            <span className="flex-1">{label}</span>
            <ChevronRight
              aria-hidden
              className="text-muted-foreground size-4 shrink-0 @max-[12rem]:hidden"
            />
          </button>
        ))}
      </nav>
    </div>
  );
}
