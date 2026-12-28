"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "~/components/ui/button";
import { getBrowserToOpen } from "./in-app-browser";

interface OtherBrowserProps {
  /** For when this was mistaken for another app's browser. */
  onTryHere: () => void;
}

/** Google refuses to sign in inside other apps, so this leads out of them. */
export function OtherBrowser({ onTryHere }: OtherBrowserProps) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const address = `${window.location.origin}/login`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <p role="status" className="text-bubble mb-3">
        Google doesn&apos;t allow sign-in inside this app. Open EthioClaw in{" "}
        {getBrowserToOpen() ?? "your browser"} and sign in there.
      </p>
      {copied === false ? (
        <p className="text-bubble font-medium break-all select-all">
          {address}
        </p>
      ) : (
        <Button
          size="touch"
          className="h-12 w-full"
          onClick={() => void handleCopy()}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Link copied" : "Copy link"}
        </Button>
      )}
      <Button
        variant="link"
        className="text-muted-foreground h-11 px-0 underline"
        onClick={onTryHere}
      >
        Try here anyway
      </Button>
    </>
  );
}
