import moment from "moment";
import { getSite } from "../get-site";
import type { BrowserStateData, StoredCookie } from "./browser-state.schema";

/** Names that sites give to the cookie of a sign-in. */
const SIGN_IN_COOKIE =
  /(^|[^a-z])(auth|jwt|login|logged|remember|sess(ion)?|sid|sso|token|user)|(auth|login|session|sess|sid|token|user)(id|_|-|\.|$)/i;
/** Visitors get these too, before they sign in. */
const NOT_A_SIGN_IN = /csrf|xsrf|anon|guest|visitor|consent|analytics|track/i;

function isSignIn({ name, httpOnly }: StoredCookie): boolean {
  return httpOnly && SIGN_IN_COOKIE.test(name) && !NOT_A_SIGN_IN.test(name);
}

export interface SignedInSite {
  site: string;
  /** When its pages were open last. */
  visitedAt: Date;
}

/**
 * Where the browser has a sign-in: one that was seen to work, or a cookie that
 * looks like one.
 */
export function listSites({
  cookies,
  origins,
  sites,
}: BrowserStateData): SignedInSite[] {
  const withCookie = new Set(
    cookies.filter(isSignIn).map(({ domain }) => getSite(domain)),
  );
  const withAnything = new Set([
    ...cookies.map(({ domain }) => getSite(domain)),
    ...origins.map(({ origin }) => getSite(new URL(origin).hostname)),
  ]);
  return Object.entries(sites)
    .filter(
      ([site, { signedInAt }]) =>
        withCookie.has(site) || (signedInAt && withAnything.has(site)),
    )
    .map(([site, { visitedAt }]) => ({
      site,
      visitedAt: moment(visitedAt).toDate(),
    }))
    .sort((a, b) => a.site.localeCompare(b.site));
}
