import type { RouterOutputs } from "~/clients/trpc";
import { ToolkitRow } from "./toolkit-row";

interface ToolkitGridProps {
  toolkits: RouterOutputs["toolkits"]["getToolkits"]["items"];
}

export function ToolkitGrid({ toolkits }: ToolkitGridProps) {
  return (
    <ul className="grid grid-cols-1 @xl:grid-cols-2 @xl:gap-x-10 @4xl:grid-cols-3">
      {toolkits.map((toolkit) => (
        <ToolkitRow key={toolkit.slug} toolkit={toolkit} />
      ))}
    </ul>
  );
}
