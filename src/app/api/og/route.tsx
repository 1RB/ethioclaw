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
const PAPER = "#FFFFFF";
const SENT = "#FF5426";
const SKY =
  "linear-gradient(180deg, #5F9FEC, #86BAF5 28%, #AFD4FB 58%, #D4E8FE 82%, #F7F9FC)";

export function GET(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!CRAWLER_UA.test(ua)) {
    return new Response("Not Found", { status: 404, headers: NO_STORE });
  }

  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title")?.slice(0, 100);
  const description = (searchParams.get("description") ?? "").slice(0, 160);

  return new ImageResponse(
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "60px 72px 72px",
        backgroundImage: SKY,
        color: INK,
      }}
    >
      <div
        style={{
          position: "absolute",
          right: "-60px",
          bottom: "-420px",
          width: "800px",
          height: "800px",
          backgroundImage:
            "radial-gradient(circle at 50% 50%, rgba(255, 232, 206, 0.95), rgba(255, 240, 224, 0.5) 28%, rgba(255, 250, 248, 0) 62%)",
        }}
      />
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
        <div style={{ fontSize: "38px", letterSpacing: "-0.02em" }}>
          EthioClaw
        </div>
      </div>
      <div
        style={{ display: "flex", flexDirection: "column", maxWidth: "980px" }}
      >
        {title ? (
          <div
            style={{
              fontSize: title.length > 60 ? "56px" : "72px",
              lineHeight: 1.1,
              letterSpacing: "-0.035em",
            }}
          >
            {title}
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "152px",
              lineHeight: 1,
              letterSpacing: "-0.05em",
            }}
          >
            <div>An assistant</div>
            <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
              <div>you</div>
              <div
                style={{
                  marginTop: "18px",
                  padding: "10px 50px 32px 44px",
                  borderRadius: "66px 66px 18px 66px",
                  backgroundColor: SENT,
                  color: PAPER,
                }}
              >
                text
              </div>
            </div>
          </div>
        )}
        {description && (
          <div style={{ marginTop: "24px", fontSize: "30px", lineHeight: 1.4 }}>
            {description}
          </div>
        )}
      </div>
    </div>,
    { width: 1200, height: 630, headers: NO_STORE },
  );
}
