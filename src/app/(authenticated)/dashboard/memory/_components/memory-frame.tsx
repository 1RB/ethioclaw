import { PageFrame } from "../../_components/shell/page-frame";

/** The page around the memories, the same while they are on their way. */
export function MemoryFrame({ children }: { children: React.ReactNode }) {
  return (
    <PageFrame
      title="Memory"
      description="What your assistant remembers about you. It also keeps a short summary of older messages, which isn't shown here."
    >
      <div className="space-y-8">{children}</div>
    </PageFrame>
  );
}
