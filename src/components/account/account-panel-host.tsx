"use client";

import { useRegisteredPanel } from "./account-panel-store";

/** In the root layout, so that the panel survives the change of page beneath it. */
export function AccountPanelHost() {
  const Panel = useRegisteredPanel();
  return Panel && <Panel />;
}
