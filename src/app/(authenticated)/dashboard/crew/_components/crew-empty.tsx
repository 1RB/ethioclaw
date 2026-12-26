import { ChevronRight } from "lucide-react";
import type { SaveCrewMemberInput } from "~/server/api/routers/assistant/saveCrewMember.schema";
import { CREW_TEMPLATES } from "./crew-templates";

interface CrewEmptyProps {
  onPick: (template: SaveCrewMemberInput) => void;
}

export function CrewEmpty({ onPick }: CrewEmptyProps) {
  return (
    <div>
      <h2 className="text-section">Start with one of these</h2>
      <p className="text-muted-foreground text-row mt-1">
        You can change anything before adding them.
      </p>
      <ul className="border-border *:border-border mt-4 grid border-t *:border-b @3xl:grid-cols-2 @3xl:gap-x-12">
        {CREW_TEMPLATES.map((template) => (
          <li key={template.name}>
            <button
              type="button"
              onClick={() => onPick(template)}
              className="hover:bg-muted focus-visible:ring-ring flex w-full items-center gap-3 rounded-md py-4 text-left transition-colors outline-none focus-visible:ring-2 @xl:px-2"
            >
              <span aria-hidden className="w-8 shrink-0 text-2xl leading-8">
                {template.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-row block font-medium">
                  {template.name}
                </span>
                <span className="text-muted-foreground text-row block">
                  {template.role}
                </span>
              </span>
              <ChevronRight className="text-muted-foreground size-4 shrink-0" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
