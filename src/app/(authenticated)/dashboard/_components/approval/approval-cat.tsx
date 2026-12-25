import { useMemo } from "react";
import type { RouterOutputs } from "~/clients/trpc";
import { CatPerch } from "~/components/cat/cat-perch";
import type { CatState } from "~/components/cat/cat-state";
import { useCardDrafts } from "../conversation/store/use-card-drafts";
import type { CardStep } from "./card-step";
import { getCardCalls } from "./get-card-calls";
import { getCatLine } from "./get-cat-line";

interface ApprovalCatProps {
  approval: RouterOutputs["assistant"]["getApproval"];
  step: CardStep;
  /** Not once the card is decided, or a newer one waits. */
  isHere: boolean;
  hasEntrance: boolean;
}

const STATES: Record<CardStep, CatState> = {
  waiting: "waiting",
  editing: "backing-off",
  sending: "letting-go",
  skipping: "stepping-back",
};

/** The cat that holds a request and asks for it. */
export function ApprovalCat({
  approval,
  step,
  isHere,
  hasEntrance,
}: ApprovalCatProps) {
  const { id, slugs, toolName, input } = approval;
  const isEdited = useCardDrafts(({ drafts }) => Boolean(drafts[id]?.length));
  const callCount = useMemo(
    () => getCardCalls(slugs, toolName, input).length,
    [slugs, toolName, input],
  );

  return (
    <CatPerch
      sentence={getCatLine(step, { slugs, callCount, input }, isEdited)}
      state={isHere ? STATES[step] : "gone"}
      hasEntrance={hasEntrance}
    />
  );
}
