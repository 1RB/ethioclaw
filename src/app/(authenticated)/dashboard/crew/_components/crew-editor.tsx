"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import type { SaveCrewMemberInput } from "~/server/api/routers/assistant/saveCrewMember.schema";
import { CrewEditorForm } from "./crew-editor-form";

interface CrewEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SaveCrewMemberInput;
}

export function CrewEditor({ open, onOpenChange, draft }: CrewEditorProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        showCloseButton={false}
        className="w-full gap-0 overflow-y-auto data-[state=closed]:duration-150 data-[state=open]:duration-200 sm:max-w-md"
      >
        <SheetHeader className="p-4 md:p-6">
          <SheetTitle>
            {draft.id ? `Edit ${draft.name}` : "New crew member"}
          </SheetTitle>
          <SheetDescription>
            Your assistant hands them work that fits their role. You can also
            mention them with @ in chat.
          </SheetDescription>
        </SheetHeader>
        <CrewEditorForm draft={draft} onClose={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
