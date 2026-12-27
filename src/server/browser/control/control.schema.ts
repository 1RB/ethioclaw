import { z } from "zod";
import { liveEvent } from "../live/live-event.schema";

const place = {
  x: z.number().min(0).max(4_000),
  y: z.number().min(0).max(4_000),
};

/** What the user does on the page themselves, in the page's own pixels. */
export const userStep = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("click"),
    ...place,
    count: z.number().int().min(1).max(3).default(1),
    button: z.enum(["left", "right"]).default("left"),
  }),
  z.object({
    type: z.literal("drag"),
    ...place,
    toX: place.x,
    toY: place.y,
  }),
  /** Goes to whatever has the focus. It is never stored. */
  z.object({ type: z.literal("type"), text: z.string().min(1).max(5_000) }),
  z.object({
    type: z.literal("key"),
    /** As browsers name them, such as "Enter", "Backspace" or "Control+a". */
    key: z.string().min(1).max(40),
  }),
  z.object({
    type: z.literal("scroll"),
    ...place,
    dx: z.number().min(-10_000).max(10_000).default(0),
    dy: z.number().min(-10_000).max(10_000).default(0),
  }),
  /**
   * For the `picker` of the state: a place in its options, or a date as its field
   * writes it. Null closes it.
   */
  z.object({
    type: z.literal("pick"),
    value: z.string().max(40).nullable(),
  }),
  z.object({ type: z.literal("back") }),
  z.object({ type: z.literal("forward") }),
  z.object({ type: z.literal("reload") }),
  /** An address, or words to search for. */
  z.object({ type: z.literal("go"), address: z.string().min(1).max(2_000) }),
]);
export type UserStep = z.infer<typeof userStep>;

/** Which browser of theirs, as `session` of the live view names it. */
export const sessionName = z.string().regex(/^[\w-]{1,80}$/);

const target = { instanceId: z.string().min(1), session: sessionName };

/** What the app asks of the browser for the user, wherever it runs. */
export const controlRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("takeOver"), ...target }),
  z.object({
    action: z.literal("act"),
    ...target,
    steps: z.array(userStep).min(1).max(50),
  }),
  z.object({ action: z.literal("handBack"), ...target }),
  /** Null for all of them. */
  z.object({
    action: z.literal("signOut"),
    instanceId: z.string().min(1),
    site: z.string().nullable(),
  }),
]);
export type ControlRequest = z.infer<typeof controlRequest>;

export const controlReply = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("done"),
    /** How it is now, if it is about an open page. */
    state: liveEvent.options[0].nullable(),
  }),
  /** A step didn't work. The ones before it were done. */
  z.object({ status: z.literal("failed"), message: z.string() }),
  /** There is no such page any more. */
  z.object({ status: z.literal("closed") }),
  /** The assistant has it, since they did nothing for a while. */
  z.object({ status: z.literal("not_yours") }),
]);
export type ControlReply = z.infer<typeof controlReply>;
