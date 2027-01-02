import { z } from "zod";

const MAX_LENGTH = 300;

/** Of a Claude subscription, which Anthropic doesn't allow other apps to use. */
const SUBSCRIPTION_TOKEN = "sk-ant-oat";
/** Manages an organization and can't ask Claude anything. */
const ADMIN_KEY = "sk-ant-admin";
/** It goes into a header, so nothing else may be in it. */
const API_KEY = /^sk-ant-[\w-]{20,}$/;

export const saveOwnKeyInput = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Paste your key")
    .max(MAX_LENGTH, "That's too long for a key")
    .superRefine((key, ctx) => {
      const message = key.startsWith(SUBSCRIPTION_TOKEN)
        ? "That belongs to a Claude subscription, which can't be used in other apps. Create an API key instead."
        : key.startsWith(ADMIN_KEY)
          ? "That's an admin key. Create an ordinary API key instead."
          : API_KEY.test(key) || key === ""
            ? null
            : "That doesn't look like a Claude API key. It starts with sk-ant-.";
      if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    }),
});
export type SaveOwnKeyInput = z.infer<typeof saveOwnKeyInput>;
