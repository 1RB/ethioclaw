"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { cn } from "~/lib/utils";
import { AccountActions } from "./account-actions";
import { isActivePath, PRIMARY_NAV, SECONDARY_NAV } from "./nav-items";
import { NavLink } from "./nav-link";
import { PendingCount } from "./pending-count";

const TAB =
  "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs";

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const moreActive = SECONDARY_NAV.some((n) => isActivePath(pathname, n.href));

  return (
    <nav
      aria-label="Main"
      className="border-border bg-background flex shrink-0 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(TAB, active ? "text-foreground font-medium" : "text-muted-foreground")}
          >
            <Icon className="size-5" />
            {label}
            {href === "/dashboard" && (
              <PendingCount className="absolute top-1 left-1/2 ml-2" />
            )}
          </Link>
        );
      })}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          className={cn(TAB, moreActive ? "text-foreground font-medium" : "text-muted-foreground")}
        >
          <Menu className="size-5" />
          More
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
          <SheetHeader className="pb-0">
            <SheetTitle>More</SheetTitle>
            <SheetDescription className="sr-only">
              Other sections and account options
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-0.5 px-3 pb-4">
            {SECONDARY_NAV.map((item) => (
              <NavLink key={item.href} {...item} onNavigate={() => setOpen(false)} />
            ))}
            <AccountActions />
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
