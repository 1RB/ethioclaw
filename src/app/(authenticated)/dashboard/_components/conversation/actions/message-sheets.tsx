"use client";

import { useRef } from "react";
import { ResponsiveSheet } from "~/components/ui/responsive-sheet";
import type { ComposerUi } from "../contract";
import { useComposerUi } from "../store/use-composer-ui";
import { useConversation } from "../store/use-conversation";
import { StepsList } from "../tool-details/steps-list";
import { getBubbleText } from "./get-bubble-text";
import { SelectableText } from "./selectable-text";
import { VersionsList } from "./versions-list";

const TITLES: Record<NonNullable<ComposerUi["sheet"]>["type"], string> = {
  steps: "What I did",
  versions: "Edits",
  text: "Select text",
  full: "Full message",
  request: "Full request",
};

/** The sheet that `sheet` in useComposerUi names. One per thread. */
export function MessageSheets() {
  const sheet = useComposerUi((state) => state.sheet);
  // Its content stays while it slides away.
  const lastRef = useRef(sheet);
  if (sheet) lastRef.current = sheet;
  const shown = sheet ?? lastRef.current;

  const message = useConversation(({ messages }) =>
    shown
      ? messages.find(({ id }) => id === shown.target.messageId)
      : undefined,
  );

  return (
    <ResponsiveSheet
      open={sheet !== null && message !== undefined}
      onOpenChange={(open) => !open && useComposerUi.setState({ sheet: null })}
      title={shown ? TITLES[shown.type] : ""}
    >
      {shown && message && (
        <>
          {shown.type === "steps" && <StepsList replyId={message.id} />}
          {shown.type === "versions" && <VersionsList messageId={message.id} />}
          {(shown.type === "text" || shown.type === "full") && (
            <SelectableText text={getBubbleText(message, shown.target)} />
          )}
          {shown.type === "request" && (
            <SelectableText text={message.note ?? ""} />
          )}
        </>
      )}
    </ResponsiveSheet>
  );
}
