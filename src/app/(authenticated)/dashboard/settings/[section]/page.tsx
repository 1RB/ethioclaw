import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireInstance } from "../../_components/require-instance";
import { SECTION_TEXTS, settingsSection } from "../_components/settings-pages";
import { SettingsSectionPage } from "../_components/settings-section-page";

interface PageProps {
  params: Promise<{ section: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const section = settingsSection.safeParse((await params).section);
  return { title: section.success ? SECTION_TEXTS[section.data].title : "" };
}

export default async function Page({ params }: PageProps) {
  const section = settingsSection.safeParse((await params).section);
  if (!section.success) notFound();
  await requireInstance();

  return <SettingsSectionPage section={section.data} />;
}
