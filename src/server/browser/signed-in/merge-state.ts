import { getSite, getSiteOfUrl } from "../get-site";
import type {
  BrowserStateData,
  StorageState,
  StoredCookie,
  StoredOrigin,
} from "./browser-state.schema";

const MAX_SITES = 60;
const MAX_ORIGIN_CHARS = 400_000;
const MAX_TOTAL_CHARS = 3_000_000;

export interface SessionState {
  /** What the session had when it began, or when it was kept last. */
  base: StorageState;
  current: StorageState;
  /** What `getRevision` said when it was read for the first time. */
  revision: number;
  /** The sites it opened itself, as opposed to what those loaded. */
  visited: Iterable<string>;
  signedIn: Iterable<string>;
}

/** Goes up each time the user signs out. Clocks of two servers can differ. */
export function getRevision({ signedOut }: BrowserStateData): number {
  return Math.max(0, ...Object.values(signedOut));
}

const getCookieKey = ({ name, domain, path, partitionKey }: StoredCookie) =>
  JSON.stringify([name, domain, path, partitionKey ?? ""]);
const getOriginKey = ({ origin }: StoredOrigin) => origin;

/**
 * Puts what a session changed into what is stored now. What it left alone stays
 * as another one may have made it since.
 */
function mergeItems<Item>(
  stored: Item[],
  base: Item[],
  current: Item[],
  getKey: (item: Item) => string,
): Item[] {
  const toMap = (items: Item[]) =>
    new Map(items.map((item) => [getKey(item), item]));
  const before = toMap(base);
  const after = toMap(current);
  const merged = toMap(stored);
  const isSame = (a: Item | undefined, b: Item | undefined) =>
    JSON.stringify(a) === JSON.stringify(b);
  for (const [key, item] of before) {
    if (!after.has(key) && isSame(merged.get(key), item)) merged.delete(key);
  }
  for (const [key, item] of after) {
    if (!isSame(before.get(key), item)) merged.set(key, item);
  }
  return [...merged.values()];
}

/** The largest first, since a sign-in is small. */
function limitOrigins(origins: StoredOrigin[]): StoredOrigin[] {
  const sized = origins
    .map((origin) => {
      const chars = JSON.stringify(origin).length;
      if (chars <= MAX_ORIGIN_CHARS) return { origin, chars };
      const plain = {
        origin: origin.origin,
        localStorage: origin.localStorage,
      };
      return { origin: plain, chars: JSON.stringify(plain).length };
    })
    .filter(({ chars }) => chars <= MAX_ORIGIN_CHARS)
    .sort((a, b) => a.chars - b.chars);
  let left = MAX_TOTAL_CHARS;
  return sized.flatMap(({ origin, chars }) => {
    left -= chars;
    return left >= 0 ? [origin] : [];
  });
}

export function mergeState(
  stored: BrowserStateData,
  { base, current, revision, visited, signedIn }: SessionState,
  now: number,
): BrowserStateData {
  const { signedOut } = stored;
  const isSignedOut = (site: string) =>
    Math.max(signedOut[site] ?? 0, signedOut["*"] ?? 0) > revision;
  const allowed = {
    cookies: ({ domain }: StoredCookie) => !isSignedOut(getSite(domain)),
    origins: ({ origin }: StoredOrigin) =>
      !isSignedOut(getSiteOfUrl(origin) ?? ""),
  };

  const sites = { ...stored.sites };
  for (const site of visited) {
    if (!isSignedOut(site)) sites[site] = { ...sites[site], visitedAt: now };
  }
  for (const site of signedIn) {
    if (!isSignedOut(site)) sites[site] = { visitedAt: now, signedInAt: now };
  }
  const kept = Object.entries(sites)
    .sort(([, a], [, b]) => b.visitedAt - a.visitedAt)
    .slice(0, MAX_SITES);
  const names = new Set(kept.map(([site]) => site));

  return {
    cookies: mergeItems(
      stored.cookies,
      base.cookies.filter(allowed.cookies),
      current.cookies.filter(allowed.cookies),
      getCookieKey,
    ).filter(
      ({ domain, expires }) =>
        names.has(getSite(domain)) && (expires < 0 || expires * 1_000 > now),
    ),
    origins: limitOrigins(
      mergeItems(
        stored.origins,
        base.origins.filter(allowed.origins),
        current.origins.filter(allowed.origins),
        getOriginKey,
      ).filter(({ origin }) => names.has(getSiteOfUrl(origin) ?? "")),
    ),
    sites: Object.fromEntries(kept),
    signedOut,
  };
}

/** Without what belongs to a site, or without anything. */
export function leaveOutSite(
  state: StorageState,
  site: string | null,
): StorageState {
  if (site === null) return { cookies: [], origins: [] };
  return {
    cookies: state.cookies.filter(({ domain }) => getSite(domain) !== site),
    origins: state.origins.filter(
      ({ origin }) => getSiteOfUrl(origin) !== site,
    ),
  };
}

export function signOutOf(
  stored: BrowserStateData,
  site: string | null,
): BrowserStateData {
  const revision = getRevision(stored) + 1;
  const { [site ?? ""]: _site, ...sites } = stored.sites;
  return {
    ...leaveOutSite(stored, site),
    sites: site === null ? {} : sites,
    signedOut:
      site === null
        ? { "*": revision }
        : { ...stored.signedOut, [site]: revision },
  };
}
