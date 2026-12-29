"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Pencil } from "lucide-react";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { CrewAskForm } from "./crew-ask-form";

type CrewMember = RouterOutputs["assistant"]["listCrew"][number];

interface CrewRowProps {
  member: CrewMember;
  onEdit: () => void;
}

export function CrewRow({ member, onEdit }: CrewRowProps) {
  const [isAsking, setIsAsking] = useState(false);
  // Kept here, so that closing the field doesn't lose what is in it
  const [task, setTask] = useState("");
  const askRef = useRef<HTMLButtonElement>(null);

  const handleClose = () => {
    flushSync(() => setIsAsking(false));
    askRef.current?.focus();
  };

  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 @xl:grid-cols-[2rem_minmax(0,1fr)_auto_auto]">
      <span aria-hidden className="text-2xl leading-8">
        {member.emoji}
      </span>
      <div>
        <h2 className="text-row font-medium break-words">{member.name}</h2>
        <p className="text-muted-foreground text-row break-words">
          {member.role}
        </p>
      </div>
      {isAsking ? (
        <div className="col-start-2 -col-end-1 row-start-2 mt-2">
          <CrewAskForm
            name={member.name}
            task={task}
            onTaskChange={setTask}
            onClose={handleClose}
            onLeave={() => setIsAsking(false)}
          />
        </div>
      ) : (
        <Button
          ref={askRef}
          variant="outline"
          size="fit"
          className="col-start-2 row-start-2 mt-2 justify-self-start @xl:col-start-3 @xl:row-start-1 @xl:mt-0"
          aria-label={`Give a task to ${member.name}`}
          onClick={() => setIsAsking(true)}
        >
          Give a task
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-touch"
        className="text-muted-foreground col-start-3 row-start-1 -mr-2 @xl:col-start-4"
        aria-label={`Edit ${member.name}`}
        onClick={onEdit}
      >
        <Pencil className="size-4.5" />
      </Button>
    </li>
  );
}
