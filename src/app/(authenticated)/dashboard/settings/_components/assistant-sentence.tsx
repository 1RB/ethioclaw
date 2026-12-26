"use client";

import type { RouterOutputs } from "~/clients/trpc";
import {
  writingStyle as writingStyles,
  type WritingStyle,
} from "~/server/api/routers/trustclaw/updateIdentity.schema";
import { useOpenRow } from "../../_components/shell/use-open-row";
import { ApprovalSettings } from "./approval-settings";
import { AssistantNameForm } from "./assistant-name-form";
import { SentenceValue } from "./sentence-value";
import { WritingStyleField } from "./writing-style-field";

type ApprovalMode = NonNullable<
  RouterOutputs["trustclaw"]["getInstance"]["instance"]
>["approvalMode"];

const STYLES: Record<WritingStyle, string> = {
  professional: "professionally",
  friendly: "in a friendly way",
  playful: "playfully",
  lowercase: "casually, no capitals",
  custom: "the way you described",
};

const FORM_ID = "assistant-form";

interface AssistantSentenceProps {
  name: string;
  writingStyle: string | null;
  customStyle: string | null;
  /** From the setup screens of an earlier version, which had a style in it. */
  hasOwnPersonality: boolean;
  approvalMode: ApprovalMode;
}

/** How the assistant is, said by itself. Each value opens its form below. */
export function AssistantSentence({
  name,
  writingStyle,
  customStyle,
  hasOwnPersonality,
  approvalMode,
}: AssistantSentenceProps) {
  const openId = useOpenRow((state) => state.openId);
  const saved = writingStyles.nullable().catch(null).parse(writingStyle);
  const style = saved
    ? STYLES[saved]
    : hasOwnPersonality
      ? "in my own way"
      : "plainly";

  const renderForm = () => {
    switch (openId) {
      case "my-name":
        return <AssistantNameForm name={name} />;
      case "my-style":
        return (
          <WritingStyleField
            current={writingStyle}
            customStyle={customStyle}
            hasOwnPersonality={hasOwnPersonality}
          />
        );
      case "my-limits":
        return <ApprovalSettings currentMode={approvalMode} />;
      default:
        return null;
    }
  };
  const form = renderForm();

  return (
    <>
      <h1 className="sr-only">Settings</h1>
      <p className="text-muted-foreground text-[1.625rem] leading-10 tracking-[-0.025em] text-pretty">
        I&apos;m{" "}
        <SentenceValue id="my-name" label="Name" controls={FORM_ID}>
          {name}
        </SentenceValue>
        . I write{" "}
        <SentenceValue id="my-style" label="Writing style" controls={FORM_ID}>
          {style}
        </SentenceValue>
        . I{" "}
        <SentenceValue id="my-limits" label="Approvals" controls={FORM_ID}>
          {approvalMode === "ask" ? "ask first" : "act without asking"}
        </SentenceValue>
        {approvalMode === "ask" &&
          " before I send, change, delete or buy anything"}
        .
      </p>
      {form && (
        <div
          key={openId}
          id={FORM_ID}
          className="raised rounded-panel mt-4 p-4 transition-opacity duration-160 starting:opacity-0"
        >
          {form}
        </div>
      )}
    </>
  );
}
