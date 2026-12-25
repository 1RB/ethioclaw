import { env } from "~/env";
import { db } from "~/server/clients/db";
import { checkModels } from "./check-models";

export interface ServiceStatus {
  status: "ok" | "degraded" | "error" | "unknown";
  latencyMs: number;
  message?: string;
}

export interface SystemStatus {
  overall: "ok" | "degraded" | "error";
  timestamp: string;
  region: string;
  services: {
    models: ServiceStatus;
    database: ServiceStatus;
    telegram: ServiceStatus;
  };
}

async function checkDatabase(): Promise<ServiceStatus> {
  const start = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return { status: "ok", latencyMs: Date.now() - start };
  } catch (error) {
    console.error("[status] check failed:", error);
    return {
      status: "error",
      latencyMs: Date.now() - start,
      message: "Unreachable",
    };
  }
}

async function checkTelegram(): Promise<ServiceStatus> {
  if (!env.TELEGRAM_BOT_TOKEN) {
    return { status: "unknown", latencyMs: 0, message: "Not configured" };
  }
  const start = Date.now();
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`,
      { signal: AbortSignal.timeout(8000) },
    );
    const latencyMs = Date.now() - start;
    if (res.ok) {
      const data = (await res.json()) as { ok: boolean };
      return {
        status: data.ok ? "ok" : "error",
        latencyMs,
      };
    }
    return {
      status: "error",
      latencyMs,
      message: `HTTP ${res.status}`,
    };
  } catch (error) {
    console.error("[status] check failed:", error);
    return {
      status: "error",
      latencyMs: Date.now() - start,
      message: "Unreachable",
    };
  }
}

export async function getSystemStatus(): Promise<SystemStatus> {
  const [models, database, telegram] = await Promise.all([
    checkModels(),
    checkDatabase(),
    checkTelegram(),
  ]);

  const hasError =
    models.status === "error" ||
    database.status === "error" ||
    telegram.status === "error";
  const hasDegraded =
    models.status === "degraded" ||
    database.status === "degraded" ||
    telegram.status === "degraded";
  const overall = hasError ? "error" : hasDegraded ? "degraded" : "ok";

  return {
    overall,
    timestamp: new Date().toISOString(),
    region: process.env.VERCEL_REGION ?? "unknown",
    services: { models, database, telegram },
  };
}
