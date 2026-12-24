"use client";

import Link from "next/link";
import { trpc } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { getBubbleClass } from "../message/bubble-shape";
import { useConversationActions } from "../store/use-conversation-actions";

const REMINDER = "Remind me every weekday at 9 to plan my day";
const CHIP =
  "h-auto min-h-11 max-w-full rounded-full py-2 text-left font-normal text-balance whitespace-normal";

function getStarters(slugs: string[]): string[] {
  const has = (...names: string[]) =>
    slugs.some((slug) => names.includes(slug));
  return [
    ...(has("gmail", "outlook") ? ["Catch me up on today's email"] : []),
    ...(has("googlecalendar", "outlook") ? ["What's on tomorrow?"] : []),
    REMINDER,
  ];
}

/** The first thing said, and a few ways to go on. None of it is stored. */
export function EmptyThread({ assistantName }: { assistantName: string }) {
  const { send } = useConversationActions();
  const { data, isLoading } = trpc.toolkits.getToolkits.useQuery({
    isConnected: true,
    limit: 100,
  });
  const starters = getStarters(data?.items.map(({ slug }) => slug) ?? []);

  return (
    <div className="space-y-3 pt-6">
      <div
        className={`${getBubbleClass({ side: "them", joinsAbove: false, joinsBelow: false })} text-bubble w-fit max-w-[min(88%,40rem)]`}
      >
        <p className="text-balance">
          Hi, I&apos;m {assistantName}. What can I take care of?
        </p>
      </div>
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap">
        {isLoading ? (
          <Skeleton className="h-11 w-64 rounded-full" />
        ) : (
          <>
            {data?.items.length === 0 && (
              <Button asChild variant="outline" size="touch" className={CHIP}>
                <Link href="/dashboard/toolkits">Connect my email</Link>
              </Button>
            )}
            {starters.map((text) => (
              <Button
                key={text}
                variant="outline"
                size="touch"
                className={CHIP}
                onClick={() => send({ text })}
              >
                {text}
              </Button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
