// The browser's only way out. It looks names up itself and connects to exactly
// the address it checked, so no page can reach this server or its network, not
// by a redirect and not by a name that changes its address in between.
import { lookup } from "node:dns/promises";
import { createServer, request as httpRequest } from "node:http";
import { connect } from "node:net";
import { pathToFileURL } from "node:url";
import { blockAddresses, isPublicAddress } from "./is-public-address.mjs";

const CONNECT_LIMIT_MS = 15_000;
const IDLE_LIMIT_MS = 120_000;
const PORTS = new Set([80, 443]);
const HOP_HEADERS = [
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "proxy-connection", "te", "trailer",
];

function withoutHopHeaders(headers) {
  const rest = { ...headers };
  for (const name of HOP_HEADERS) delete rest[name];
  return rest;
}

/** The address to connect to, or null if this may not be reached. */
export async function resolveTarget(hostname, port, resolve = lookup) {
  if (!PORTS.has(port)) return null;
  const host = hostname.replace(/^\[|\]$/g, "");
  const found = await resolve(host, { all: true });
  // One private address among them is enough to refuse.
  if (!found.every(({ address }) => isPublicAddress(address))) return null;
  return (found.find(({ family }) => family === 4) ?? found[0])?.address ?? null;
}

export function createProxy(resolve = lookup, send = httpRequest) {
  const server = createServer(async (request, response) => {
    const refuse = (status, text) => {
      if (!response.headersSent) response.writeHead(status);
      response.end(text);
    };
    try {
      const url = new URL(request.url ?? "");
      if (url.protocol !== "http:") return refuse(400, "Bad request");
      const port = Number(url.port || 80);
      const address = await resolveTarget(url.hostname, port, resolve);
      if (!address) return refuse(403, "This address can't be opened");
      const upstream = send(
        {
          host: address,
          port,
          method: request.method,
          path: url.pathname + url.search,
          headers: { ...withoutHopHeaders(request.headers), host: url.host },
          timeout: IDLE_LIMIT_MS,
        },
        (answer) => {
          answer.on("error", () => response.destroy());
          try {
            response.writeHead(
              answer.statusCode ?? 502,
              withoutHopHeaders(answer.headers),
            );
          } catch {
            // Any site can send a status or header that Node refuses to pass on.
            answer.destroy();
            return refuse(502, "The site's answer makes no sense");
          }
          answer.pipe(response);
        },
      );
      upstream.on("timeout", () => upstream.destroy());
      upstream.on("error", () => refuse(502, "The site didn't answer"));
      response.on("close", () => upstream.destroy());
      request.pipe(upstream);
    } catch {
      refuse(502, "The site wasn't found");
    }
  });

  server.on("connect", async (request, client, head) => {
    client.on("error", () => client.destroy());
    const refuse = (status) => client.end(`HTTP/1.1 ${status}\r\n\r\n`);
    try {
      const url = new URL(`https://${request.url}`);
      const port = Number(url.port || 443);
      const address = await resolveTarget(url.hostname, port, resolve);
      if (!address) return refuse("403 Forbidden");
      const upstream = connect({ host: address, port });
      const limit = setTimeout(() => upstream.destroy(), CONNECT_LIMIT_MS);
      upstream.on("connect", () => {
        clearTimeout(limit);
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        upstream.write(head);
        upstream.pipe(client).pipe(upstream);
      });
      for (const [socket, other] of [
        [upstream, client],
        [client, upstream],
      ]) {
        socket.setTimeout(IDLE_LIMIT_MS, () => socket.destroy());
        socket.on("close", () => other.destroy());
      }
      upstream.on("error", () => client.destroy());
    } catch {
      refuse("502 Bad Gateway");
    }
  });
  server.on("clientError", (_error, socket) => socket.destroy());
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  blockAddresses(
    (process.env.BLOCKED_ADDRESSES ?? "").split(/[\s,]+/).filter(Boolean),
  );
  createProxy().listen(3128, "0.0.0.0", () => console.info("[egress] ready"));
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => process.exit(0));
  }
}
