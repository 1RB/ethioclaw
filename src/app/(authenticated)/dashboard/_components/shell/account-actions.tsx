"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ThemeToggle } from "~/components/core/theme-toggle";
import { Button } from "~/components/ui/button";
import { authClient } from "~/clients/auth/react";

export function AccountActions() {
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex items-center justify-between">
      <Button
        variant="ghost"
        className="text-muted-foreground h-11 px-3 font-normal md:h-9"
        onClick={() => void handleLogout()}
      >
        <LogOut />
        Log out
      </Button>
      <ThemeToggle />
    </div>
  );
}
