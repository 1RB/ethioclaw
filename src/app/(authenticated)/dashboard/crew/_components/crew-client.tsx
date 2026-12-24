"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { trpc } from "~/clients/trpc";
import { ErrorDisplay } from "~/components/core/error-display";
import { Button } from "~/components/ui/button";
import {
  MAX_CREW,
  type SaveCrewMemberInput,
} from "~/server/api/routers/assistant/saveCrewMember.schema";
import { PageFrame } from "../../_components/shell/page-frame";
import { CrewEditor } from "./crew-editor";
import { CrewEmpty } from "./crew-empty";
import { CrewListSkeleton } from "./crew-list.skeleton";
import { CrewRow } from "./crew-row";
import { BLANK_CREW_MEMBER } from "./crew-templates";

export function CrewClient() {
  const [open, setOpen] = useState(false);
  // Kept separate from `open` so the form stays put while the sheet closes.
  const [draft, setDraft] = useState<SaveCrewMemberInput>(BLANK_CREW_MEMBER);
  const { data, isLoading, error, refetch } =
    trpc.assistant.listCrew.useQuery();

  const isFull = (data?.length ?? 0) >= MAX_CREW;

  const edit = (next: SaveCrewMemberInput) => {
    setDraft(next);
    setOpen(true);
  };

  return (
    <PageFrame
      title="Crew"
      description="Specialists your assistant can hand work to. Give one a task here, or mention them with @ in chat."
      action={
        <Button
          className="h-11 sm:h-9"
          disabled={isFull}
          aria-describedby={isFull ? "crew-full" : undefined}
          onClick={() => edit(BLANK_CREW_MEMBER)}
        >
          <Plus />
          New member
        </Button>
      }
    >
      {isFull && (
        <p id="crew-full" className="mb-6 text-sm">
          Your crew is full. It can have up to {MAX_CREW} members, so remove
          one to add someone new.
        </p>
      )}
      {isLoading ? (
        <CrewListSkeleton />
      ) : error && !data ? (
        <ErrorDisplay
          message="Your crew couldn't be loaded."
          retryText="Try again"
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <CrewEmpty onPick={edit} />
      ) : (
        <ul className="divide-border border-border divide-y border-y">
          {data.map((member) => (
            <CrewRow
              key={member.id}
              member={member}
              onEdit={() => edit(member)}
            />
          ))}
        </ul>
      )}
      <CrewEditor open={open} onOpenChange={setOpen} draft={draft} />
    </PageFrame>
  );
}
