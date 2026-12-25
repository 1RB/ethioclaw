"use client";

import { useEffect, useState } from "react";
import type { AccountPanelMode } from "./account-panel-store";

const SLOW_MS = 4_000;
const STUCK_MS = 12_000;

/** Says what takes so long once the account is there and the thread isn't. */
export function ArrivalStatus({ mode }: { mode: AccountPanelMode }) {
  const [state, setState] = useState<"quick" | "slow" | "stuck">("quick");

  useEffect(() => {
    const timers = [
      setTimeout(() => setState("slow"), SLOW_MS),
      setTimeout(() => setState("stuck"), STUCK_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div
      role="status"
      className="text-row flex min-h-11 flex-wrap items-center gap-x-2"
    >
      {state === "slow" && (
        <p className="text-muted-foreground">
          {mode === "register" ? "Account created. " : ""}Opening your
          conversation…
        </p>
      )}
      {state === "stuck" && (
        <>
          <p>This is taking longer than it should.</p>
          <button
            type="button"
            onClick={() => window.location.assign("/dashboard")}
            className="focus-visible:ring-ring h-11 rounded-sm font-medium underline underline-offset-2 outline-none focus-visible:ring-2"
          >
            Reload
          </button>
        </>
      )}
    </div>
  );
}
