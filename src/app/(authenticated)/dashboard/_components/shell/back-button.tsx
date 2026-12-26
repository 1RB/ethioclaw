"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "~/components/ui/button";
import { getParentPath, TODAY_PATH } from "./screens";
import { useShell } from "./shell-context";

/** From a page to the door it is behind. */
export function BackButton() {
  const parent = getParentPath(usePathname());
  const { goBack } = useShell();

  return (
    <Button
      asChild
      variant="ghost"
      size="icon-touch"
      className="rounded-full [&_svg]:size-6!"
    >
      <Link
        href={parent}
        aria-label={
          parent === TODAY_PATH ? "Back to Today" : "Back to Settings"
        }
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          goBack();
        }}
      >
        <ChevronLeft />
      </Link>
    </Button>
  );
}
