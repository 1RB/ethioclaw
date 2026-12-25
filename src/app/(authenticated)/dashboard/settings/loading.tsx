import { PageFrame } from "../_components/shell/page-frame";
import { SettingsPageSkeleton } from "./_components/settings-page.skeleton";

export default function Loading() {
  return (
    <PageFrame title="Settings">
      <SettingsPageSkeleton />
    </PageFrame>
  );
}
