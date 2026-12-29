import { type Metadata } from "next";
import moment from "moment";
import { SitePage } from "~/app/_components/site-page";
import { getSystemStatus } from "~/lib/system-status";
import { StatusRow } from "./_components/status-row";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "System status",
  description: "Current state of the services EthioClaw depends on.",
};

const SUMMARY = {
  ok: "All services are working",
  degraded: "Some services are slow or limited",
  error: "Some services are down",
} as const;

export default async function StatusPage() {
  const { overall, services, region, timestamp } = await getSystemStatus();
  const checkedAt = moment.utc(timestamp).format("D MMM YYYY, HH:mm:ss [UTC]");
  const isPaused =
    overall === "degraded" && services.models.message === "Paused";

  return (
    <SitePage>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 md:py-20">
        <h1 className="text-3xl md:text-4xl">
          {isPaused ? "Replies are paused right now" : SUMMARY[overall]}
        </h1>
        <p className="text-muted-foreground text-row mt-3">
          <time
            dateTime={timestamp}
            title={region === "unknown" ? checkedAt : `${checkedAt}, ${region}`}
          >
            Checked just now.
          </time>{" "}
          Reload to check again.
        </p>
        <ul className="divide-border border-border mt-10 divide-y border-y">
          <StatusRow
            name="AI models"
            description="Generates the assistant's replies"
            service={services.models}
          />
          <StatusRow
            name="Database"
            description="Stores accounts, chats and memory"
            service={services.database}
          />
          <StatusRow
            name="Telegram"
            description="Delivers messages to the Telegram bot"
            service={services.telegram}
          />
        </ul>
      </main>
    </SitePage>
  );
}
