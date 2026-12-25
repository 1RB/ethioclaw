"use client";

import { useEffect } from "react";
import { setToastsHeld } from "~/components/core/toast-layer";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { MessageMenu } from "./message-menu";

const close = () => useComposerUi.setState({ menu: null });

/** The hold menu with the reaction bar. One per thread, opened by `menu` in useComposerUi. */
export function MessageActions() {
  const menu = useComposerUi((state) => state.menu);
  const message = useConversation(({ messages }) =>
    menu ? messages.find(({ id }) => id === menu.target.messageId) : undefined,
  );

  // It was unsent, here or on another device.
  const isGone = menu !== null && message?.unsent !== null;
  useEffect(() => {
    if (isGone) close();
  }, [isGone]);

  const isOpen = menu !== null;
  useEffect(() => {
    if (!isOpen) return;
    setToastsHeld(true);
    return () => setToastsHeld(false);
  }, [isOpen]);

  if (!menu || !message || isGone) return null;
  return <MessageMenu menu={menu} message={message} onClose={close} />;
}
