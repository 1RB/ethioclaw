import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { CrewAskForm } from "./crew-ask-form";

type CrewMember = RouterOutputs["assistant"]["listCrew"][number];

interface CrewRowProps {
  member: CrewMember;
  onEdit: () => void;
}

export function CrewRow({ member, onEdit }: CrewRowProps) {
  return (
    <li className="py-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="w-8 shrink-0 text-2xl leading-8">
          {member.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-section leading-6 break-words">{member.name}</h2>
          <p className="text-muted-foreground text-row break-words">
            {member.role}
          </p>
        </div>
        <Button
          variant="ghost"
          className="h-11 pointer-fine:h-9"
          onClick={onEdit}
          aria-label={`Edit ${member.name}`}
        >
          Edit
        </Button>
      </div>
      <div className="mt-3 @xl:pl-11">
        <CrewAskForm name={member.name} />
      </div>
    </li>
  );
}
