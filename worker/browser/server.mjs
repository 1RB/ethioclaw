import { chromium } from "playwright-core";

const server = await chromium.launchServer({
  host: "0.0.0.0",
  port: 3000,
  wsPath: "/",
  chromiumSandbox: true,
  proxy: { server: process.env.PROXY_URL, bypass: "<-loopback>" },
  args: [
    "--disable-quic",
    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
  ],
});
console.info("[browser] ready");
// Docker starts it again.
server.on("close", () => process.exit(1));
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => void server.close());
}
