import { PageFrame } from "../_components/shell/page-frame";
import { ToolkitsClientSkeleton } from "./_components/toolkits-client.skeleton";

export default function Loading() {
  return (
    <PageFrame
      title="Apps"
      description="Connect the apps you want your assistant to work with."
    >
      <ToolkitsClientSkeleton />
    </PageFrame>
  );
}
