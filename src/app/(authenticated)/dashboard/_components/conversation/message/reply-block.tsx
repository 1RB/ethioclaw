"use client";

import { BriefCard } from "../../brief/brief-card";
import { LivePanel } from "../../panel/live-panel";
import type { ThreadItem } from "../contract";
import { CardBlock } from "./card-block";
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
      return <CardBlock message={message} approvalId={block.approvalId} />;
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
