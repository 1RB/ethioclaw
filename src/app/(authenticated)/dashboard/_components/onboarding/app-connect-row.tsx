import Image from "next/image";
import { Check } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { APP_DESCRIPTIONS } from "./onboarding.consts";

type Integration =
  RouterOutputs["trustclaw"]["getIntegrationAuthLinks"]["integrations"][number];

interface AppConnectRowProps {
  integration: Integration;
  connected: boolean;
  waiting: boolean;
  onOpen: () => void;
}

export function AppConnectRow({
  integration: { toolkit, name, logo, redirectUrl },
  connected,
  waiting,
  onOpen,
}: AppConnectRowProps) {
  const url = redirectUrl?.startsWith("https://") ? redirectUrl : null;

  return (
    <li className="flex items-center gap-3 py-3.5">
      {logo && (
        <Image
          src={logo}
          alt=""
          width={28}
          height={28}
          unoptimized
          className={cn(
            "size-7 shrink-0 object-contain",
            toolkit === "github" && "dark:invert",
          )}
        />
      )}
      <div className="text-row min-w-0 flex-1">
        <p className="font-medium">{name}</p>
        <p className="text-muted-foreground" aria-live="polite">
          {waiting && !connected
            ? "Finish signing in on the other tab"
            : APP_DESCRIPTIONS[toolkit]}
        </p>
      </div>
      {connected ? (
        <p className="text-row flex shrink-0 items-center gap-1.5 font-medium">
          <Check className="size-4" />
          Connected
        </p>
      ) : url ? (
        <Button
          asChild
          variant={waiting ? "ghost" : "outline"}
          className="h-11 shrink-0 shadow-none"
        >
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onOpen}
            aria-label={`${waiting ? "Open again" : "Connect"}: ${name}`}
          >
            {waiting ? "Open again" : "Connect"}
          </a>
        </Button>
      ) : (
        <p className="text-muted-foreground text-row shrink-0">Unavailable</p>
      )}
    </li>
  );
}
