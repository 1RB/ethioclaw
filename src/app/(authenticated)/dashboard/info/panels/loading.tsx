import { PanelsSkeleton } from "../../_components/panel/panels.skeleton";
import { PageFrame } from "../../_components/shell/page-frame";

export default function Loading() {
  return (
    <PageFrame
      title="Panels"
      description="Trackers, lists and tables your assistant builds and keeps up to date."
    >
      <PanelsSkeleton />
    </PageFrame>
  );
}
