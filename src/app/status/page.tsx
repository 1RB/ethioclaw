import { type Metadata } from "next";
import moment from "moment";
import { EthioClawBrand } from "~/app/_components/ethioclaw-brand";
import { SiteFooter } from "~/app/_components/site-footer";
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

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-border border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-5 md:px-8">
          <EthioClawBrand size="md" logoLink="/" className="min-h-11" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-14 md:py-20">
        <h1 className="text-3xl md:text-4xl">{SUMMARY[overall]}</h1>
        <p className="text-muted-foreground mt-3 text-sm">
          Checked {moment.utc(timestamp).format("MMM D, YYYY, HH:mm:ss")} UTC
          {region !== "unknown" && `, region ${region}`}
        </p>
        <ul className="divide-border border-border mt-10 divide-y border-y">
          <StatusRow
            name="AI models"
            description="Generates the assistant's replies"
            service={services.fireworks}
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
      <SiteFooter />
    </div>
  );
}
