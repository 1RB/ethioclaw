import type { NextRequest } from "next/server";

export const runtime = "edge";

const CRAWLER_UA =
  /bot|crawler|spider|twitterbot|facebookexternalhit|linkedinbot|discordbot|slackbot|whatsapp|pinterest|googlebot|bingbot|yandex|applebot|telegrambot|embedly|quora|outbrain/i;

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0, must-revalidate",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

/**
 * The picture of a shared link, 1200 by 630. It is drawn once and comes along
 * with this code, so a crawler that gives up quickly still gets it.
 */
export async function GET(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!CRAWLER_UA.test(ua)) {
    return new Response("Not Found", { status: 404, headers: NO_STORE });
  }

  const picture = await fetch(
    new URL("../../../../public/share.png", import.meta.url),
  );
  return new Response(picture.body, {
    headers: { ...NO_STORE, "Content-Type": "image/png" },
  });
}
