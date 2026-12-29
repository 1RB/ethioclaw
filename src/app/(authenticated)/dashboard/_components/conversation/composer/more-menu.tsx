"use client";

import {
  AudioLines,
  Blocks,
  Camera,
  File,
  Image as ImageIcon,
  Users,
} from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { cn } from "~/lib/utils";
import { TODAY_PATH } from "../../shell/screens";
import { useShell } from "../../shell/shell-context";

const APPS_PATH = "/dashboard/toolkits";

export type MoreAction = "photos" | "camera" | "files" | "talk" | "crew";

interface MoreMenuProps {
  pinned: RouterOutputs["assistant"]["listPanels"];
  canTalk: boolean;
  onPick: (action: MoreAction) => void;
  onLeave: () => void;
}

/** What is behind the +: things to add, and what else can help, within reach of a thumb. */
export function MoreMenu({ pinned, canTalk, onPick, onLeave }: MoreMenuProps) {
  const { openDoor, openPage } = useShell();
  const tiles = [
    { id: "photos", label: "Photos", icon: ImageIcon },
    { id: "camera", label: "Camera", icon: Camera },
    { id: "files", label: "Files", icon: File },
    ...(canTalk
      ? [{ id: "talk", label: "Talk", icon: AudioLines } as const]
      : []),
    { id: "crew", label: "Crew", icon: Users },
    { id: "apps", label: "Apps", icon: Blocks },
  ] as const;
  const pick = (id: (typeof tiles)[number]["id"]) => {
    if (id !== "apps") return onPick(id);
    onLeave();
    openPage(APPS_PATH);
  };

  return (
    // Pressed with the keyboard up, it stays up
    <div
      className="flex flex-col gap-3"
      onMouseDown={(event) => event.preventDefault()}
    >
      <div className="grid grid-cols-3 gap-2">
        {tiles.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => pick(id)}
            className={cn(
              "press bg-foreground/5 hover:bg-foreground/10 focus-visible:ring-ring text-detail rounded-control flex h-16 min-w-0 flex-col items-center justify-center gap-1.5 outline-none focus-visible:ring-2",
              id === "camera" && "pointer-fine:hidden",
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
    </div>
  );
}
