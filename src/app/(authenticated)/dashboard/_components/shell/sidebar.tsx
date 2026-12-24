"use client";

import { EthioClawBrand } from "~/app/_components/ethioclaw-brand";
import { AccountActions } from "./account-actions";
import { PRIMARY_NAV, SECONDARY_NAV } from "./nav-items";
import { NavLink } from "./nav-link";
import { PendingCount } from "./pending-count";

export function Sidebar() {
  return (
    <aside className="border-border bg-sidebar hidden w-60 shrink-0 flex-col border-r p-3 md:flex">
      <EthioClawBrand size="sm" logoLink="/dashboard" className="px-3 py-3" />
      <nav aria-label="Main" className="mt-2 flex flex-1 flex-col gap-0.5">
        {PRIMARY_NAV.map((item) => (
          <NavLink key={item.href} {...item}>
            {item.href === "/dashboard" && <PendingCount />}
          </NavLink>
        ))}
        <div className="h-5" />
        {SECONDARY_NAV.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}
      </nav>
      <AccountActions />
    </aside>
  );
}
