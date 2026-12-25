import { createRemoteJWKSet } from "jose";
import { z } from "zod";

export const HELLO_ISSUER = "https://id.hello.et";
export const HELLO_DISCOVERY_URL = `${HELLO_ISSUER}/.well-known/openid-configuration`;

const LIMIT_MS = 10_000;
const KEEP_MS = 60 * 60_000;

const discoverySchema = z.object({
  issuer: z.literal(HELLO_ISSUER),
  jwks_uri: z.string().url(),
  userinfo_endpoint: z.string().url(),
});

interface HelloProvider {
  userinfoUrl: string;
  /** Finds the key that a token was signed with. It fetches new ones itself. */
  getKey: ReturnType<typeof createRemoteJWKSet>;
}

let kept: { provider: HelloProvider; until: number } | null = null;

/** Where hello answers, by its own description. Throws if it can't be reached. */
export async function getHelloProvider(): Promise<HelloProvider> {
  if (kept && kept.until > Date.now()) return kept.provider;
  const response = await fetch(HELLO_DISCOVERY_URL, {
    signal: AbortSignal.timeout(LIMIT_MS),
    cache: "no-store",
  });
  const discovery = discoverySchema.parse(await response.json());
  const provider = {
    userinfoUrl: discovery.userinfo_endpoint,
    getKey: createRemoteJWKSet(new URL(discovery.jwks_uri)),
  };
  kept = { provider, until: Date.now() + KEEP_MS };
  return provider;
}

/** What hello says about whoever this access token is for. */
export async function fetchHelloUserinfo(
  accessToken: string,
): Promise<unknown> {
  const { userinfoUrl } = await getHelloProvider();
  const response = await fetch(userinfoUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(LIMIT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`userinfo ${response.status}`);
  return response.json();
}
