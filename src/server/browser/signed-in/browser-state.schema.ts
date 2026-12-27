import { z } from "zod";

export const storedCookie = z.object({
  name: z.string(),
  value: z.string(),
  domain: z.string(),
  path: z.string(),
  /** In seconds, or -1 until the browser closes. */
  expires: z.number(),
  httpOnly: z.boolean(),
  secure: z.boolean(),
  sameSite: z.enum(["Strict", "Lax", "None"]),
  partitionKey: z.string().optional(),
});
export type StoredCookie = z.infer<typeof storedCookie>;

/** Whatever else Playwright keeps for an origin, such as IndexedDB, stays as it is. */
export const storedOrigin = z
  .object({
    origin: z.string(),
    localStorage: z.array(z.object({ name: z.string(), value: z.string() })),
  })
  .passthrough();
export type StoredOrigin = z.infer<typeof storedOrigin>;

/** What Playwright calls the storage state of a context. */
export const storageState = z.object({
  cookies: z.array(storedCookie),
  origins: z.array(storedOrigin),
});
export type StorageState = z.infer<typeof storageState>;

export const browserState = storageState.extend({
  /** The sites that were opened, by name. Nobody else's cookies are kept. */
  sites: z.record(
    z.object({
      visitedAt: z.number(),
      /** When a sign-in there was seen to work. */
      signedInAt: z.number().optional(),
    }),
  ),
  /**
   * That the user signed out of a site, or of all under "*", counted up each time.
   * A browser that was open before may still have the old sign-in, and must not
   * bring it back.
   */
  signedOut: z.record(z.number()),
});
export type BrowserStateData = z.infer<typeof browserState>;

export const EMPTY_STATE: BrowserStateData = {
  cookies: [],
  origins: [],
  sites: {},
  signedOut: {},
};
