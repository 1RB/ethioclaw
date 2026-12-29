import { PageFrame } from "../../_components/shell/page-frame";

export default function NotFound() {
  return (
    <PageFrame title="Not here">
      <p className="text-row">
        There is no setting at this address. The list of all settings has it.
      </p>
    </PageFrame>
  );
}
