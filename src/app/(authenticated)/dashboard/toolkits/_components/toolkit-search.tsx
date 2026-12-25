"use client";

import { Search } from "lucide-react";
import { SearchInput } from "~/components/core/search-input";
import { Spinner } from "~/components/ui/spinner";

interface ToolkitSearchProps {
  onSearch: (query: string) => void;
  isLoading?: boolean;
}

export function ToolkitSearch({ onSearch, isLoading }: ToolkitSearchProps) {
  return (
    <div className="text-muted-foreground relative w-full @xl:w-72">
      <span className="absolute top-1/2 left-3 -translate-y-1/2">
        {isLoading ? <Spinner /> : <Search className="size-4" />}
      </span>
      <SearchInput
        type="search"
        placeholder="Search apps"
        aria-label="Search apps"
        className="text-foreground h-11 pl-9 pointer-fine:h-9"
        debounceMs={300}
        onSearch={onSearch}
      />
    </div>
  );
}
