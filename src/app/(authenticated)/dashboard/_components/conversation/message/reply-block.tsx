"use client";

import { ApprovalCard } from "../../approval/approval-card";
import { BrowserCard } from "../../browser/browser-card";
import { BriefCard } from "../../brief/brief-card";
import { LivePanel } from "../../panel/live-panel";
import { HoverActions } from "../actions/hover-actions";
import { MessageGestures } from "../actions/message-gestures";
import type { ThreadItem } from "../contract";
import { MessageFiles } from "../files/message-files";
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
        // Once it is decided all of it opens, so nothing may lie on it
        <div className="group/bubble relative max-w-[40rem] has-data-decided:flex has-data-decided:items-start has-data-decided:pointer-fine:gap-1">
          <MessageGestures
            message={message}
            bubbleKey=""
            approvalId={block.approvalId}
            className="rounded-panel w-full"
          >
            <ApprovalCard id={block.approvalId} />
          </MessageGestures>
          <div className="absolute top-2 right-2 group-has-data-decided/bubble:static group-has-data-decided/bubble:mt-2">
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
    case "browser":
      return <BrowserCard messageId={message.id} done={block.done} />;
    case "connect":
      return <ConnectionActions connections={block.connections} />;
    case "connect_card":
      return <ConnectCard message={message} toolkit={block.toolkit} />;
    case "files": {
      const fileId = block.files[0]?.fileId;
      return (
        <div className="group/bubble flex items-center gap-1">
          <MessageGestures
            message={message}
            bubbleKey=""
            fileId={fileId}
            className="rounded-bubble flex max-w-[min(80%,34rem)] origin-bottom-left flex-col items-start gap-0.5"
          >
            <MessageFiles
              files={block.files}
              side="them"
              joinsAbove={false}
              joinsBelow={false}
            />
          </MessageGestures>
          <HoverActions message={message} bubbleKey="" fileId={fileId} />
        </div>
      );
    }
    case "receipt":
      return <Receipt text={block.text} isFailed={block.isFailed} />;
  }
}
