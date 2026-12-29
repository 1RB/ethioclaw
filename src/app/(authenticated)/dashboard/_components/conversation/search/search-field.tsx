import { Search, X } from "lucide-react";
import { cn } from "~/lib/utils";
import type { MessageSearch } from "./use-message-search";

const MAX_QUERY = 100;

interface SearchFieldProps {
  search: MessageSearch;
  className?: string;
  hasClear?: boolean;
  onFocus?: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  /** At its end, such as which match is shown. */
  children?: React.ReactNode;
}

export function SearchField({
  search: { inputRef, typed, type },
  className,
  hasClear = true,
  onFocus,
  onKeyDown,
  children,
}: SearchFieldProps) {
  return (
    <div
      className={cn(
        "flex h-11 min-w-0 flex-1 items-center rounded-full pl-3.5",
        className,
      )}
    >
      <Search aria-hidden className="text-muted-foreground size-4.5 shrink-0" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={MAX_QUERY}
        value={typed}
        onChange={({ target }) => type(target.value)}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        placeholder="Search"
        aria-label="Search messages"
        className="text-bubble placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent px-2.5 outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {children}
      {hasClear && typed !== "" && (
        <button
          type="button"
          aria-label="Clear"
          onClick={() => {
            type("");
            inputRef.current?.focus();
          }}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2"
        >
          <span className="bg-muted-foreground/20 flex size-5 items-center justify-center rounded-full">
            <X aria-hidden className="size-3" />
          </span>
        </button>
      )}
    </div>
  );
}
