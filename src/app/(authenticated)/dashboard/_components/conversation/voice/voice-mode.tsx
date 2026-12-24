"use client";

import dynamic from "next/dynamic";
import { useComposerUi } from "../store/use-composer-ui";

const VoiceScreen = dynamic(
  () => import("./voice-screen").then((module) => module.VoiceScreen),
  { ssr: false },
);

const close = () => useComposerUi.setState({ isVoiceOpen: false });

/** Shown by `isVoiceOpen` in useComposerUi. */
export function VoiceMode() {
  const isOpen = useComposerUi((state) => state.isVoiceOpen);
  return isOpen ? <VoiceScreen onClose={close} /> : null;
}
