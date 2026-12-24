import { z } from "zod";

export const allowedModelSchema = z.enum([
  "accounts/fireworks/models/kimi-k2p6",
  "accounts/fireworks/models/kimi-k2p5",
  "accounts/fireworks/models/deepseek-v4-pro",
  "accounts/fireworks/models/glm-5p1",
]);
