"use client";

import { ApprovalCard } from "../../approval/approval-card";
import { BriefCard } from "../../brief/brief-card";
import { LivePanel } from "../../panel/live-panel";
import { HoverActions } from "../actions/hover-actions";
import { MessageGestures } from "../actions/message-gestures";
import type { ThreadItem } from "../contract";
import { ConnectCard } from "./connect-card";
import { ConnectionActions } from "./connection-actions";
import type { ReplyBlock as Block } from "./get-reply-blocks";
import { Receipt } from "./receipt";
import { ToDoChip } from "./to-do-chip";

interface ReplyBlockProps {
  message: ThreadItem;
  block: Exclude<Block, { type: "bubble" }>;
}

/** Anything a reply shows that isn't text. */
export function ReplyBlock({ message, block }: ReplyBlockProps) {
  switch (block.type) {
    case "card":
      return (
        <div className="group/bubble relative max-w-[40rem]">
          <MessageGestures
            message={message}
            bubbleKey=""
            approvalId={block.approvalId}
            className="rounded-panel w-full"
          >
            <ApprovalCard id={block.approvalId} />
          </MessageGestures>
          <div className="absolute top-2 right-2">
            <HoverActions
              message={message}
              bubbleKey=""
              approvalId={block.approvalId}
            />
          </div>
        </div>
      );
    case "panel":
      return (
        <div className="max-w-[40rem]">
          <LivePanel panelId={block.panelId} />
        </div>
      );
    case "brief":
      return (
        <div className="max-w-[40rem]">
          <BriefCard {...block.brief} />
        </div>
      );
    case "to_do":
      return (
        <ToDoChip
          suggestionId={block.suggestionId}
          title={block.title}
          label={block.label}
          prompt={block.prompt}
        />
      );
    case "connect":
      return <ConnectionActions connections={block.connections} />;
    case "connect_card":
      return <ConnectCard message={message} toolkit={block.toolkit} />;
    case "receipt":
      return <Receipt text={block.text} isFailed={block.isFailed} />;
  }
}
