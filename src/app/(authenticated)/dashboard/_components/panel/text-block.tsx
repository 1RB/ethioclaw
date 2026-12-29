import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import { TaskMark } from "../conversation/message/task-mark";
import { isHttpUrl } from "./is-http-url";

type TextBlockProps = Pick<Extract<PanelBlock, { type: "text" }>, "markdown">;

const COMPONENTS: Components = {
  a: ({ href, children }) =>
    isHttpUrl(href) ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="focus-visible:ring-ring rounded-sm underline underline-offset-2 outline-none focus-visible:ring-2"
      >
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  input: ({ checked }) => (
    <TaskMark isDone={checked === true} className="text-muted-foreground" />
  ),
};

// Images are dropped: a remote one would reveal when the panel is opened.
const DISALLOWED = ["img"];

export function TextBlock({ markdown }: TextBlockProps) {
  return (
    <div className="[&_blockquote]:bg-muted [&_code]:bg-muted [&_td]:border-border [&_th]:border-border [&_blockquote]:rounded-control [&_h3]:text-row [&_h4]:text-row space-y-2 leading-relaxed break-words [&_.task-list-item]:relative [&_.task-list-item]:-ml-5 [&_.task-list-item]:list-none [&_.task-list-item]:pl-6 [&_blockquote]:px-3 [&_blockquote]:py-2 [&_code]:rounded [&_code]:px-1 [&_h1]:text-base [&_h2]:text-base [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_strong]:font-semibold [&_table]:block [&_table]:overflow-x-auto [&_td]:border-b [&_td]:py-1.5 [&_td]:pr-4 [&_th]:border-b [&_th]:py-1.5 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={COMPONENTS}
        disallowedElements={DISALLOWED}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
