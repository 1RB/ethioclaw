import type { RouterOutputs } from "~/clients/trpc";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";
import { ToolkitRow } from "./toolkit-row";

interface ToolkitListProps {
  toolkits: RouterOutputs["toolkits"]["getToolkits"]["items"];
}

export function ToolkitList({ toolkits }: ToolkitListProps) {
  return (
    <SettingsCard>
      <SettingsList>
        {toolkits.map((toolkit) => (
          <ToolkitRow key={toolkit.slug} toolkit={toolkit} />
        ))}
      </SettingsList>
    </SettingsCard>
  );
}
