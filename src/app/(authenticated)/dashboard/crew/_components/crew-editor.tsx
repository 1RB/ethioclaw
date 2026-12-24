"use client";

import { useId, useState } from "react";
import { Button } from "~/components/ui/button";
import { ResponsiveSheet } from "~/components/ui/responsive-sheet";
import { Spinner } from "~/components/ui/spinner";
import type { SaveCrewMemberInput } from "~/server/api/routers/assistant/saveCrewMember.schema";
import { CrewEditorForm } from "./crew-editor-form";

interface CrewEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SaveCrewMemberInput;
}

export function CrewEditor({ open, onOpenChange, draft }: CrewEditorProps) {
  const formId = useId();
  const [isSaving, setIsSaving] = useState(false);

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      size="full"
      title={draft.id ? `Edit ${draft.name}` : "New crew member"}
      description="Your assistant hands them work that fits their role. You can also mention them with @."
      footer={
        <div className="flex w-full gap-2">
          <Button
            type="button"
            variant="ghost"
            size="touch"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            size="touch"
            className="flex-1"
            disabled={isSaving}
          >
            {isSaving && <Spinner />}
            {draft.id ? "Save changes" : "Add to crew"}
          </Button>
        </div>
      }
    >
      <CrewEditorForm
        key={draft.id ?? draft.name}
        formId={formId}
        draft={draft}
        onSavingChange={setIsSaving}
        onClose={() => onOpenChange(false)}
      />
    </ResponsiveSheet>
  );
}
