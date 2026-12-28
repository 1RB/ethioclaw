// Looks for due tasks and forgotten messages every minute, which Vercel's free
// plan does only once a day.
const EVERY_MS = 60_000;

async function tick() {
  try {
    const response = await fetch("http://worker:3000/api/cron/trustclaw", {
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
      signal: AbortSignal.timeout(50_000),
    });
    if (!response.ok) console.error("[tick] answered", response.status);
  } catch (error) {
    console.error("[tick] failed:", error);
  }
  setTimeout(tick, EVERY_MS - (Date.now() % EVERY_MS));
}

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => process.exit(0));
}
void tick();
