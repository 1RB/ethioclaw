"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { AgentMark } from "~/components/core/agent-mark";
import { useHydrated } from "~/components/core/use-hydrated";
import { useMediaQuery } from "~/components/core/use-media-query";
import { Button } from "~/components/ui/button";
import { SearchSide } from "../conversation/search/search-side";
import { useComposerUi } from "../conversation/store/use-composer-ui";
import { PAGES, SETTINGS_PAGE } from "./destinations";
import { getDepth, THREAD_PATH } from "./screens";
import { saveShellPreference, SIDEBAR_SMALL_COOKIE } from "./shell-preferences";
import { SIDEBAR_ITEM, SidebarItem, SidebarLabel } from "./sidebar-item";
import { useLogOut } from "./use-log-out";

const CHAT = { href: THREAD_PATH, label: "Chat", icon: MessageCircle } as const;

/**
 * The way to every page on wide screens. It is a row of icons below 1280px, or
 * once someone made it small. Searching takes its place, beside the thread.
 */
export function Sidebar({ initialSmall }: { initialSmall: boolean }) {
  const pathname = usePathname();
  const isWide = useMediaQuery("(min-width: 64rem)");
  const isSearchOpen = useComposerUi((state) => state.isSearchOpen);
  const isHydrated = useHydrated();
  const { isPending, logOut } = useLogOut();
  const [isSmall, setIsSmall] = useState(initialSmall);

  // The button went away with the search open, and the focus with it
  const searchRef = useRef<HTMLButtonElement>(null);
  const wasSearchOpenRef = useRef(isSearchOpen);
  useEffect(() => {
    const hasClosed = wasSearchOpenRef.current && !isSearchOpen;
    wasSearchOpenRef.current = isSearchOpen;
    if (hasClosed && document.activeElement === document.body) {
      searchRef.current?.focus();
    }
  }, [isSearchOpen]);

  const isCurrent = (href: string) =>
    href === THREAD_PATH ? getDepth(pathname) < 2 : pathname.startsWith(href);
  const toggle = () => {
    setIsSmall(!isSmall);
    saveShellPreference(SIDEBAR_SMALL_COOKIE, !isSmall);
  };
  const shortcut =
    isHydrated && navigator.userAgent.includes("Mac") ? "⌘K" : "Ctrl K";

  const renderLink = ({
    href,
    label,
    icon,
  }: (typeof PAGES)[number] | typeof CHAT | typeof SETTINGS_PAGE) => (
    <li key={href}>
      <SidebarItem label={label} isSmall={isSmall}>
        <Link
          href={href}
          aria-current={isCurrent(href) ? "page" : undefined}
          className={SIDEBAR_ITEM}
        >
          <SidebarLabel icon={icon} label={label} />
        </Link>
      </SidebarItem>
    </li>
  );

  if (isSearchOpen && isWide) {
    return (
      <aside className="border-sidebar-border bg-sidebar w-[280px] shrink-0 border-r">
        <SearchSide />
      </aside>
    );
  }

  return (
    <aside
      data-small={isSmall || undefined}
      className="group/side border-sidebar-border bg-sidebar flex w-17 shrink-0 flex-col border-r px-3 pb-3 max-lg:hidden not-data-small:xl:w-[280px]"
    >
      <div className="flex h-15 shrink-0 items-center justify-between">
        <Link
          href={THREAD_PATH}
          aria-label="EthioClaw"
          className="focus-visible:ring-ring flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2"
        >
          <AgentMark size={24} />
        </Link>
        <Button
          variant="ghost"
          size="icon-touch"
          aria-label="Make the sidebar smaller"
          title="Make the sidebar smaller"
          onClick={toggle}
          className="text-muted-foreground hidden group-not-data-small/side:xl:inline-flex"
        >
          <PanelLeftClose />
        </Button>
      </div>

      <nav
        aria-label="Pages"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
      >
        <SidebarItem label="Search" isSmall={isSmall}>
          <button
            ref={searchRef}
            type="button"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => useComposerUi.setState({ isSearchOpen: true })}
            className={SIDEBAR_ITEM}
          >
            <SidebarLabel icon={Search} label="Search" hint={shortcut} />
          </button>
        </SidebarItem>
        <ul className="space-y-1">{[CHAT, ...PAGES].map(renderLink)}</ul>
      </nav>

      <ul className="mt-3 shrink-0 space-y-1">
        {renderLink(SETTINGS_PAGE)}
        <li>
          <SidebarItem label="Log out" isSmall={isSmall}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => void logOut()}
              className={SIDEBAR_ITEM}
            >
              <SidebarLabel icon={LogOut} label="Log out" />
            </button>
          </SidebarItem>
        </li>
        {isSmall && (
          <li className="max-xl:hidden">
            <SidebarItem label="Make the sidebar wider" isSmall>
              <button type="button" onClick={toggle} className={SIDEBAR_ITEM}>
                <SidebarLabel
                  icon={PanelLeftOpen}
                  label="Make the sidebar wider"
                />
              </button>
            </SidebarItem>
          </li>
        )}
      </ul>
    </aside>
  );
}
