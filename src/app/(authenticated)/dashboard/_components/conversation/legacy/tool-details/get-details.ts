import { z } from "zod";
import type { ToolLogEntry } from "../../../tool-results/tool-log-entry";
import { getWorkbenchData } from "../../../tool-results/workbench/schema";

const crewResult = z.object({ result: z.string() });

export interface ToolDetails {
  /** Written by a crew member for people to read. */
  report: string | null;
  sections: Array<{ title: string; value: unknown }>;
}

export function getToolDetails(entry: ToolLogEntry): ToolDetails {
  const crew = crewResult.safeParse(entry.result);
  if (entry.toolName === "delegate" && crew.success) {
    return {
      report: crew.data.result,
      sections: [{ title: "Request", value: entry.args }],
    };
  }

  const run = getWorkbenchData(entry);
  const runSections = run
    ? [
        { title: "Code", value: run.code },
        { title: "Output", value: run.stdout },
        { title: "Errors", value: run.stderr ?? run.error },
      ].filter((section) => section.value)
    : [];
  // Code on its own means the output came in a shape the parser doesn't know.
  if (runSections.length > 1) return { report: null, sections: runSections };

  return {
    report: null,
    sections: [
      ...(Object.keys(entry.args).length > 0
        ? [{ title: "Request", value: entry.args }]
        : []),
      ...(entry.result === undefined
        ? []
        : [{ title: "Result", value: entry.result }]),
    ],
  };
}
