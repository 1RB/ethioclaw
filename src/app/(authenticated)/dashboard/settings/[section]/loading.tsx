"use client";

import { useParams } from "next/navigation";
import { PageFrame } from "../../_components/shell/page-frame";
import { SECTION_TEXTS, settingsSection } from "../_components/settings-pages";
import { SettingsSkeleton } from "../_components/settings.skeleton";

export default function Loading() {
  const section = settingsSection.safeParse(useParams().section);
  const texts = section.success
    ? SECTION_TEXTS[section.data]
    : { title: "Settings" };

  return (
    <PageFrame {...texts}>
      <SettingsSkeleton />
    </PageFrame>
  );
}
