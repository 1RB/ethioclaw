import { MODEL_NAMES } from "../../allowed-models.schema";
import type { WritingStyle } from "../../updateIdentity.schema";
import type { SettingChanges } from "./read-changes";

const STYLES: Record<WritingStyle, string> = {
  professional: "professional",
  friendly: "friendly",
  playful: "playful",
  lowercase: "casual, no capitals",
  custom: "your own",
};

/** One sentence for each change, as Activity shows it. */
export function describeChanges({
  name,
  writingStyle,
  timezone,
  model,
}: SettingChanges): string[] {
  const style = writingStyle?.writingStyle;
  const place = timezone?.split("/").at(-1)?.replace(/_/g, " ");
  return [
    ...(name === undefined ? [] : [`Changed its name to ${name}`]),
    ...(writingStyle
      ? [`Changed its writing style to ${style ? STYLES[style] : "standard"}`]
      : []),
    ...(place ? [`Changed your time zone to ${place}`] : []),
    ...(model ? [`Changed the model to ${MODEL_NAMES[model]}`] : []),
  ];
}
