"use client";

import { useEffect } from "react";
import { AccountPanel } from "./account-panel";
import { registerAccountPanel } from "./account-panel-store";

/** Has the panel ready, closed, from the moment that this page works. */
export function useAccountPanel(): void {
  useEffect(() => registerAccountPanel(AccountPanel), []);
}
