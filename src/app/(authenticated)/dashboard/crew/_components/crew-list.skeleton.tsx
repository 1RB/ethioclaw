import { Skeleton } from "~/components/ui/skeleton";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";

export function CrewListSkeleton() {
  return (
    <SettingsCard>
      <SettingsList>
        {Array.from({ length: 3 }, (_, i) => (
          <li
            key={i}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
          >
            <Skeleton className="size-8" />
            <div className="flex-1 space-y-2 py-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-3/5" />
            </div>
            <div className="w-full pl-11 @xl:w-auto @xl:pl-0">
              <Skeleton className="rounded-control h-11 w-28 pointer-fine:h-9" />
            </div>
          </li>
        ))}
      </SettingsList>
    </SettingsCard>
  );
}
