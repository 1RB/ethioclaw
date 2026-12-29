import { Skeleton } from "~/components/ui/skeleton";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";

export function MemoryListSkeleton() {
  return (
    <div>
      <div className="mb-3 flex h-5 items-center px-4">
        <Skeleton className="h-4 w-24" />
      </div>
      <SettingsCard>
        <SettingsList>
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="space-y-2 px-4 py-4">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-24" />
            </li>
          ))}
        </SettingsList>
      </SettingsCard>
    </div>
  );
}
