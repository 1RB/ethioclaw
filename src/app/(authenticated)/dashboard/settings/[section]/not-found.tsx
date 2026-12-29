import Link from "next/link";
import { Button } from "~/components/ui/button";
import { PageFrame } from "../../_components/shell/page-frame";
import { SETTINGS_PATH } from "../../_components/shell/screens";

export default function NotFound() {
  return (
    <PageFrame
      title="Setting not found"
      description="This link doesn't lead to a setting."
    >
      <Button asChild variant="outline" size="fit">
        <Link href={SETTINGS_PATH}>See all settings</Link>
      </Button>
    </PageFrame>
  );
}
