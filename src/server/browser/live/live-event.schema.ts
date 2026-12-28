import { z } from "zod";
import { pagePicker } from "../control/page-picker.schema";

/** One line each of `GET /api/browser/live`. */
export const liveEvent = z.discriminatedUnion("type", [
  /** Comes first, and again whenever one of these changes. */
  z.object({
    type: z.literal("state"),
    /** "starting" until there is a page. */
    state: z.enum(["starting", "live"]),
    /** Names the session for `browser.takeOver` and the others. Null while it starts. */
    session: z.string().nullable(),
    url: z.string(),
    title: z.string(),
    /** Who has it now. */
    control: z.enum(["assistant", "user"]),
    /** What the assistant does in a few words, or did last. */
    doing: z.string().nullable(),
    isBusy: z.boolean(),
    /** What the assistant asked the user to do there, or null. */
    asked: z.string().nullable(),
    tabs: z.number().int(),
    /** What the user has to choose from after they pressed such a field, or null. */
    picker: pagePicker.nullable(),
  }),
  z.object({
    type: z.literal("frame"),
    /** Base64 of a JPEG. */
    image: z.string(),
    /** Of the page in its own pixels, which the pointer and clicks are counted in. */
    width: z.number(),
    height: z.number(),
  }),
  /** Where the assistant's pointer goes, right before it does something there. */
  z.object({
    type: z.literal("pointer"),
    x: z.number(),
    y: z.number(),
    isPress: z.boolean(),
  }),
  /** A sign of life while nothing changes. */
  z.object({ type: z.literal("ping") }),
  /**
   * The last line. After "time" the client asks again. After "closed" there is no
   * page any more.
   */
  z.object({ type: z.literal("end"), reason: z.enum(["time", "closed"]) }),
]);
export type LiveEvent = z.infer<typeof liveEvent>;
export type LiveState = Extract<LiveEvent, { type: "state" }>;

export const watchRequest = z.object({
  instanceId: z.string().min(1),
  /** Null for the one that is used now. */
  session: z.string().nullable(),
  /** Whether to wait for one to open, since the assistant is about to. */
  shouldWait: z.boolean(),
});
export type WatchRequest = z.infer<typeof watchRequest>;
