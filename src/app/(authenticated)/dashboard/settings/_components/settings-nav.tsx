"use client";

import { useId } from "react";
import { useShell } from "../../_components/shell/shell-context";
import { SettingsNavItem } from "./settings-nav-item";
import { DEFAULT_SETTINGS_PATH, SETTINGS_GROUPS } from "./settings-pages";
import { useSettingsValues } from "./use-settings-values";
import { SETTINGS_PATH } from "../../_components/shell/screens";

/** Everything that can be set, by name and all in sight. */
export function SettingsNav() {
  const id = useId();
  const { path } = useShell();
  const { values, hidden } = useSettingsValues();
  const current = path === SETTINGS_PATH ? DEFAULT_SETTINGS_PATH : path;

  return (
    <nav aria-label="Settings" className="space-y-6 lg:space-y-5">
      {SETTINGS_GROUPS.map(({ title, pages }) => (
        <section key={title} aria-labelledby={`${id}-${title}`}>
          <h2
            id={`${id}-${title}`}
            className="text-muted-foreground text-detail mb-2 px-4 font-normal tracking-normal lg:mb-1 lg:px-2.5"
          >
            {title}
          </h2>
          <ul className="max-lg:raised rounded-panel max-lg:divide-border max-lg:divide-y max-lg:overflow-hidden lg:space-y-0.5">
            {pages
              .filter((page) => !hidden.has(page.id))
              .map((page) => (
                <li key={page.id}>
                  <SettingsNavItem
                    page={page}
                    value={values[page.id]}
                    isCurrent={page.path === current}
                  />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
