"use client";

import { Search } from "lucide-react";
import { Input } from "~/components/ui/input";

interface MemorySearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function MemorySearch({ value, onChange }: MemorySearchProps) {
  return (
    <div className="relative w-full @xl:w-64">
      <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search memories"
        aria-label="Search memories"
        className="h-11 pl-9 pointer-fine:h-9"
      />
    </div>
  );
}
