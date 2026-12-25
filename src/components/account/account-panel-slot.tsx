"use client";

import {
  useRegisteredPanel,
  type AccountPanelProps,
} from "./account-panel-store";

/** Where the panel is rendered, once a page has registered it. */
export function AccountPanelSlot(props: AccountPanelProps) {
  const Panel = useRegisteredPanel();
  return Panel && <Panel {...props} />;
}
