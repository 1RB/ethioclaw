import { ChevronRight } from "lucide-react";
import type { SaveCrewMemberInput } from "~/server/api/routers/assistant/saveCrewMember.schema";
import { SettingsCard } from "../../settings/_components/settings-card";
import { SettingsList } from "../../settings/_components/settings-list";
import { CREW_TEMPLATES } from "./crew-templates";

interface CrewEmptyProps {
  onPick: (template: SaveCrewMemberInput) => void;
}

export function CrewEmpty({ onPick }: CrewEmptyProps) {
  return (
    <div>
      <h2 className="text-section px-4">Start with one of these</h2>
      <p className="text-muted-foreground text-detail mt-0.5 mb-3 px-4">
        You can change anything before adding them.
      </p>
      <SettingsCard>
        <SettingsList>
          {CREW_TEMPLATES.map((template) => (
            <li key={template.name}>
              <button
                type="button"
                onClick={() => onPick(template)}
                className="hover:bg-foreground/5 active:bg-foreground/8 focus-visible:ring-ring flex w-full items-center gap-3 px-4 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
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
        </SettingsList>
      </SettingsCard>
    </div>
  );
}
