import { ImageResponse } from "@vercel/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

const CRAWLER_UA =
  /bot|crawler|spider|twitterbot|facebookexternalhit|linkedinbot|discordbot|slackbot|whatsapp|pinterest|googlebot|bingbot|yandex|applebot|telegrambot|embedly|quora|outbrain/i;

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0, must-revalidate",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
};

const MARK_STROKES = ["M24 86 40 14", "M48 86 59 30", "M71 86 77 46"];

const INK = "#0D0E10";
const MUTED = "#62666D";
const SURFACE = "#FFFFFF";

export function GET(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!CRAWLER_UA.test(ua)) {
    return new Response("Not Found", { status: 404, headers: NO_STORE });
  }

  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title")?.slice(0, 100);
  const description = (searchParams.get("description") ?? "").slice(0, 160);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          backgroundColor: SURFACE,
          color: INK,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <svg
            width="48"
            height="48"
            viewBox="0 0 100 100"
            fill="none"
            stroke={INK}
            strokeWidth={9}
            strokeLinecap="round"
          >
            {MARK_STROKES.map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
          <div style={{ fontSize: "36px", letterSpacing: "-0.02em" }}>
            EthioClaw
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {title ? (
            <div
              style={{
                fontSize: title.length > 60 ? "64px" : "80px",
                lineHeight: 1.1,
                letterSpacing: "-0.035em",
                maxWidth: "860px",
              }}
            >
              {title}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "160px",
                lineHeight: 1,
                letterSpacing: "-0.045em",
              }}
            >
              <div>An assistant</div>
              <div
                style={{
                  alignSelf: "flex-end",
                  marginTop: "16px",
                  marginRight: "-40px",
                  padding: "26px 60px 42px",
                  borderRadius: "999px",
                  backgroundColor: INK,
                  color: SURFACE,
                }}
              >
                you text
              </div>
            </div>
          )}
          {description && (
            <div
              style={{
                marginTop: "28px",
                fontSize: "30px",
                lineHeight: 1.4,
                color: MUTED,
                maxWidth: "900px",
              }}
            >
              {description}
            </div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: NO_STORE },
  );
}
