import type { UserModelMessage } from "ai";

type ProviderOptions = UserModelMessage["providerOptions"];

export type JsonValue =
  | null
  | string
  | number
  | boolean
  | { [key: string]: JsonValue }
  | JsonValue[];

export type ToolResultOutput =
  | { type: "text"; value: string }
  | { type: "json"; value: JsonValue };

/** User content as the model gets it. */
export type UserContentPart =
  | { type: "text"; text: string }
  /** A data URL, or an address that stands for a stored file. */
  | { type: "image"; image: string; mediaType?: string }
  /** `data` is always such an address, see `files/file-reference.ts`. */
  | { type: "file"; data: string; mediaType: string };

export type ReconstructedMessage =
  | {
      role: "user";
      content: string | UserContentPart[];
      providerOptions?: ProviderOptions;
    }
  | {
      role: "assistant";
      content:
        | string
        | Array<
            | { type: "text"; text: string }
            | {
                type: "tool-call";
                toolCallId: string;
                toolName: string;
                input: Record<string, unknown>;
              }
          >;
      providerOptions?: ProviderOptions;
    }
  | {
      role: "tool";
      content: Array<{
        type: "tool-result";
        toolCallId: string;
        toolName: string;
        output: ToolResultOutput;
      }>;
      providerOptions?: ProviderOptions;
    };
