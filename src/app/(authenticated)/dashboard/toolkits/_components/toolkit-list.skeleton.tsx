import { Skeleton } from "~/components/ui/skeleton";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";

export function ToolkitListSkeleton() {
  return (
    <SettingsCard>
      <SettingsList>
        {Array.from({ length: 12 }, (_, i) => (
          <li key={i} className="flex min-h-17 items-center gap-3 px-4 py-3">
            <Skeleton className="rounded-control size-10" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="rounded-control ml-auto h-11 w-22 pointer-fine:h-9" />
          </li>
        ))}
      </SettingsList>
    </SettingsCard>
  );
}
