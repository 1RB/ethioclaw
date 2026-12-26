"use client";

import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { AudioLines, Search, Settings } from "lucide-react";
import { useComposerUi } from "../conversation/store/use-composer-ui";
import { openVoice } from "../conversation/voice/open-voice";
import { useSpeechSupport } from "../conversation/voice/use-speech-support";
import { SETTINGS_PAGE } from "../shell/destinations";
import { useShell } from "../shell/shell-context";

/** What a contact card has under the name. */
export function QuickActions() {
  const router = useRouter();
  const canTalk = useSpeechSupport();
  const { isThreadCovered, goBack } = useShell();

  /** The thread has to be there first, inside the tap, for the keyboard to come up. */
  const inThread = (open: () => void) => () =>
    flushSync(() => {
      if (isThreadCovered) goBack();
      open();
    });

  const actions = [
    ...(canTalk
      ? [{ label: "Talk", icon: AudioLines, onClick: inThread(openVoice) }]
      : []),
    {
      label: "Search",
      icon: Search,
      onClick: inThread(() => useComposerUi.setState({ isSearchOpen: true })),
    },
    {
      label: "Settings",
      icon: Settings,
      onClick: () => router.push(SETTINGS_PAGE.href),
    },
  ];

  return (
    <div className="mt-5 flex w-full max-w-80 gap-2 @3xl:mt-0 @3xl:w-72">
      {actions.map(({ label, icon: Icon, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className="press bg-muted hover:bg-accent focus-visible:ring-ring text-detail rounded-panel flex h-16 flex-1 flex-col items-center justify-center gap-1.5 font-medium outline-none focus-visible:ring-2"
        >
          <Icon aria-hidden className="text-signal size-5.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
