import { CHOSEN_UTC } from "~/app/(authenticated)/dashboard/settings/_components/account-timezone";
import { findTimezone } from "../../find-timezone";
import {
  updateIdentityInput,
  type UpdateIdentityInput,
} from "../../updateIdentity.schema";
import type { AllowedModel } from "../../allowed-models.schema";
import type { ChangeSettingsInput } from "../tools/change-settings.schema";

export interface SettingChanges {
  name?: string;
  writingStyle?: Pick<UpdateIdentityInput, "writingStyle" | "customStyle">;
  timezone?: string;
  model?: AllowedModel;
}

/** A name goes into the prompt, so it has to look like one. */
function isName(name: string): boolean {
  return !/[@:/\\<>*`]/.test(name) && name.split(/\s+/).length <= 4;
}

/** What a call asks for, or why it can't be done. */
export function readChanges({
  name,
  writingStyle,
  customStyle,
  timezone,
  model,
}: ChangeSettingsInput): { changes: SettingChanges } | { problem: string } {
  const style = customStyle === undefined ? writingStyle : "custom";
  const identity = updateIdentityInput.safeParse({
    name,
    writingStyle: style === "standard" ? null : style,
    customStyle,
  });
  if (!identity.success) {
    return { problem: identity.error.issues.map((i) => i.message).join(". ") };
  }
  if (identity.data.name !== undefined && !isName(identity.data.name)) {
    return { problem: "Give only a name, of up to four words" };
  }
  const zone = timezone === undefined ? undefined : findTimezone(timezone);
  if (zone === null) {
    return {
      problem: `"${timezone}" is no IANA time zone. Use one such as Africa/Addis_Ababa`,
    };
  }
  const changes: SettingChanges = {
    ...(identity.data.name !== undefined && { name: identity.data.name }),
    ...(style !== undefined && {
      writingStyle: {
        writingStyle: identity.data.writingStyle,
        customStyle: identity.data.customStyle,
      },
    }),
    // Plain "UTC" means that nobody chose.
    ...(zone && { timezone: zone === "UTC" ? CHOSEN_UTC : zone }),
    ...(model && { model }),
  };
  return Object.keys(changes).length > 0
    ? { changes }
    : { problem: "Say what to change" };
}
