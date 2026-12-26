import { AssistantNameForm } from "./assistant-name-form";
import { SettingsSection } from "./settings-section";
import { WritingStyleField } from "./writing-style-field";

interface IdentitySettingsProps {
  name: string;
  writingStyle: string | null;
  customStyle: string | null;
  /** From the setup screens of an earlier version, which had a style in it. */
  hasOwnPersonality: boolean;
}

export function IdentitySettings({
  name,
  writingStyle,
  customStyle,
  hasOwnPersonality,
}: IdentitySettingsProps) {
  return (
    <SettingsSection
      title="Your assistant"
      description="What it's called and how it writes to you."
    >
      <div className="space-y-5">
        <AssistantNameForm name={name} />
        <WritingStyleField
          current={writingStyle}
          customStyle={customStyle}
          hasOwnPersonality={hasOwnPersonality}
        />
      </div>
    </SettingsSection>
  );
}
