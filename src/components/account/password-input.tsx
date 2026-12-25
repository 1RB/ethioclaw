"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";

export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, "type">) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <div className="relative w-full">
      <Input
        {...props}
        type={isVisible ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        className={cn("pr-12", className)}
      />
      <button
        type="button"
        aria-label={isVisible ? "Hide password" : "Show password"}
        // Keeps the keyboard up
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setIsVisible((visible) => !visible)}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-control absolute inset-y-0 right-0 flex w-12 items-center justify-center transition-colors outline-none focus-visible:ring-2"
      >
        <Icon className="size-5" />
      </button>
    </div>
  );
}
