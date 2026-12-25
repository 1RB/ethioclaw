import { greeting } from "~/lib/greeting";
import { getBubbleClass } from "../message/bubble-shape";
import { HelloCat } from "./hello-cat";

/** The first thing said, for an assistant from before it was stored. */
export function EmptyThread({ assistantName }: { assistantName: string }) {
  const texts = greeting(assistantName);
  return (
    <div className="relative mt-12 space-y-0.5">
      <HelloCat isHere />
      {texts.map((text, i) => (
        <p
          key={text}
          className={`${getBubbleClass({ side: "them", joinsAbove: i > 0, joinsBelow: i < texts.length - 1 })} text-bubble w-fit max-w-[min(100%-2.75rem,40rem)]`}
        >
          {text}
        </p>
      ))}
    </div>
  );
}
