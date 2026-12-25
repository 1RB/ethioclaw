import { env } from "~/env";

/**
 * Has a fresh process answer what still waits, since this one is running out of
 * time. If that fails, the next visit, message or scheduled tick does it.
 */
export async function handOver(instanceId: string): Promise<boolean> {
  try {
    const response = await fetch(
      `${env.NEXT_PUBLIC_APP_URL}/api/cron/trustclaw/answer`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.CRON_SECRET}`,
        },
        body: JSON.stringify({ instanceId }),
      },
    );
    if (response.ok) return true;
    console.error("[agent] handing over failed:", response.status);
  } catch (error) {
    console.error("[agent] handing over failed:", error);
  }
  return false;
}
