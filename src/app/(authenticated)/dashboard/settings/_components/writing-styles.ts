import type { WritingStyle } from "~/server/api/routers/trustclaw/updateIdentity.schema";

export const WRITING_STYLES = [
  {
    value: "professional",
    label: "Professional",
    example:
      "Your 3 pm meeting has been moved to Thursday. Shall I inform Priya?",
  },
  {
    value: "friendly",
    label: "Friendly",
    example:
      "Done! Your 3 pm is on Thursday now. Shall I let Priya know so she isn't waiting?",
  },
  {
    value: "playful",
    label: "Playful",
    example: "Your 3 pm has escaped to Thursday. Shall I break it to Priya?",
  },
  {
    value: "lowercase",
    label: "Casual, no capitals",
    example: "moved your 3 pm to thursday. want me to tell priya?",
  },
] as const satisfies readonly {
  value: WritingStyle;
  label: string;
  example: string;
}[];
