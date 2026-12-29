"use client";

import { Check } from "lucide-react";
import { LogoImage } from "~/components/core/logo-image";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import {
  CONNECT_APP_NAMES,
  CONNECT_CARD_NOTE,
  CONNECT_CARD_OTHER,
  type ConnectToolkit,
} from "~/lib/connect-app";
import type { ThreadItem } from "../contract";
import { useConnectStatus } from "../store/use-connect-status";
import { useConversation } from "../store/use-conversation";
import { OtherBrowser } from "./other-browser";
import { useConnectApp } from "./use-connect-app";

interface ConnectCardProps {
  message: ThreadItem;
  toolkit: ConnectToolkit;
}

/** Connects the app that a request needs, and then the request goes on by itself. */
export function ConnectCard({ message, toolkit }: ConnectCardProps) {
  const newestId = useConversation(({ messages }) => {
    const cards = messages.filter(({ parts }) =>
      parts.some(
        (part) => part.type === "connect_card" && part.toolkit === toolkit,
      ),
    );
    return cards[cards.length - 1]?.id ?? message.id;
  });
  const isNewestConnected = useConnectStatus(newestId) === "connected";
  const connection = useConnectApp({
    replyId: message.id,
    toolkit,
    createdAt: message.createdAt,
    isNewest: newestId === message.id,
  });
  const { connect, check } = connection;
  // One connection does for every card
  const status = isNewestConnected ? "connected" : connection.status;
  const name = CONNECT_APP_NAMES[toolkit];
  const isBusy = status === "opening" || status === "checking";

  return (
    <div className="border-border bg-card rounded-panel max-w-[min(100%-2.75rem,26rem)] border p-4">
      <div role="status">
        {status === "checking" && (
          <p className="text-bubble flex items-center gap-2.5">
            <LogoImage slug={toolkit} width={24} height={24} />
            Checking the connection…
            <Spinner className="ml-auto size-5 shrink-0" />
          </p>
        )}
        {status === "connected" && (
          <p className="text-bubble flex items-center gap-2.5 font-medium">
            <LogoImage slug={toolkit} width={24} height={24} />
            {name} connected
            <Check aria-hidden className="ml-auto size-5" />
          </p>
        )}
        {status === "not_connected" && (
          <p className="text-bubble mb-3">{name} isn&apos;t connected yet.</p>
        )}
        {status === "unknown" && (
          <p className="text-bubble mb-3">
            Couldn&apos;t check the connection.
          </p>
        )}
        {status === "link_failed" && (
          <p className="text-bubble mb-3">
            Couldn&apos;t open the sign-in. Try again.
          </p>
        )}
      </div>
      {status === "blocked" && <OtherBrowser onTryHere={() => connect(true)} />}
      {!["checking", "connected", "blocked"].includes(status) && (
        <Button
          size="touch"
          disabled={isBusy}
          className="relative h-12 w-full px-10 disabled:opacity-100"
          onClick={() => (status === "unknown" ? check() : connect())}
        >
          <span className="rounded-control absolute left-2 flex size-8 items-center justify-center bg-white">
            {isBusy ? (
              <Spinner className="text-black" />
            ) : (
              <LogoImage slug={toolkit} width={20} height={20} />
            )}
          </span>
          {status === "not_connected" || status === "unknown"
            ? "Try again"
            : `Connect ${name}`}
        </Button>
      )}
      {!["checking", "connected"].includes(status) && (
        <div className="text-muted-foreground text-detail mt-3 space-y-1.5">
          <p>{CONNECT_CARD_NOTE}</p>
          <p>{CONNECT_CARD_OTHER}</p>
        </div>
      )}
    </div>
  );
}
