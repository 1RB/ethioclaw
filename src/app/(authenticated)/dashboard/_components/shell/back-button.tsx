"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { getDepth, getParentPath } from "./screens";
import { useShell } from "./shell-context";

/** Beside the thread Info has nothing above it, so there it only closes. */
export function BackButton() {
  const pathname = usePathname();
  const { goBack } = useShell();
  const isPage = getDepth(pathname) === 2;

  return (
    <Button
      asChild
      variant="ghost"
      size="icon-touch"
      className={cn("[&_svg]:size-6!", !isPage && "lg:hidden")}
    >
      <Link
        href={getParentPath(pathname)}
        aria-label={isPage ? "Back to Info" : "Back to the conversation"}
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
