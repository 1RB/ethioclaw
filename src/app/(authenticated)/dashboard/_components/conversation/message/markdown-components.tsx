import type { Components } from "react-markdown";
import { isHttpUrl } from "../../panel/is-http-url";
import { TaskMark } from "./task-mark";

const LINK =
  "text-bubble-link focus-visible:ring-ring rounded-sm underline decoration-1 underline-offset-2 outline-none [overflow-wrap:anywhere] focus-visible:ring-2";
const HEADING = "text-bubble mt-4 mb-1 font-semibold tracking-normal";

export const MARKDOWN_COMPONENTS: Components = {
  h1: ({ children }) => <h3 className={HEADING}>{children}</h3>,
  h2: ({ children }) => <h3 className={HEADING}>{children}</h3>,
  h3: ({ children }) => <h3 className={HEADING}>{children}</h3>,
  h4: ({ children }) => <h4 className={HEADING}>{children}</h4>,
  h5: ({ children }) => <h5 className={HEADING}>{children}</h5>,
  h6: ({ children }) => <h6 className={HEADING}>{children}</h6>,
  p: ({ children }) => <p className="my-2">{children}</p>,
  ul: ({ children }) => (
    <ul className="marker:text-bubble-them-muted my-2 list-disc space-y-1 pl-5">
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="marker:text-bubble-them-muted my-2 list-decimal space-y-1 pl-6"
    >
      {children}
    </ol>
  ),
  li: ({ children, className }) => (
    <li
      className={
        className?.includes("task-list-item")
          ? "relative -ml-5 list-none pl-6 [&>p]:my-1"
          : "[&>p]:my-1"
      }
    >
      {children}
    </li>
  ),
  input: ({ checked }) => (
    <TaskMark isDone={checked === true} className="text-bubble-them-muted" />
  ),
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  hr: () => <hr className="border-input my-4" />,
  blockquote: ({ children }) => (
    <blockquote className="bg-foreground/5 rounded-control my-2 px-3 py-2">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) =>
    isHttpUrl(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  // Loading a remote image could leak data through its URL, so link to it.
  img: ({ src, alt }) =>
    typeof src === "string" && isHttpUrl(src) ? (
      <a href={src} target="_blank" rel="noopener noreferrer" className={LINK}>
        {alt ? `Image: ${alt}` : "Open image"}
      </a>
    ) : null,
  code: ({ children }) => (
    <code className="bg-foreground/7 rounded px-1 py-0.5 font-mono text-[0.875em] [overflow-wrap:anywhere]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre
      tabIndex={0}
      className="bg-foreground/5 focus-visible:ring-ring rounded-control my-2 overflow-x-auto p-3 outline-none focus-visible:ring-2 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[0.8125rem]/5 [&_code]:[overflow-wrap:normal]"
    >
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div
      tabIndex={0}
      className="focus-visible:ring-ring my-2 overflow-x-auto outline-none focus-visible:ring-2"
    >
      <table className="text-row w-full text-left [overflow-wrap:normal]">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-input border-b py-1.5 pr-4 align-bottom font-medium last:pr-0">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-input/60 border-b py-1.5 pr-4 align-top last:pr-0">
      {children}
    </td>
  ),
};
