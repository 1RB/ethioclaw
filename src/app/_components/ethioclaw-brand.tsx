import Link from "next/link";
import { cn } from "~/lib/utils";
import { EthioClawLogo } from "./ethioclaw-logo";

interface EthioClawBrandProps {
  size?: "sm" | "md" | "lg";
  logoLink?: string;
  className?: string;
}

const SIZES = {
  sm: { logo: 18, text: "text-base" },
  md: { logo: 22, text: "text-lg" },
  lg: { logo: 32, text: "text-2xl" },
} as const;

export function EthioClawBrand({
  size = "md",
  logoLink,
  className,
}: EthioClawBrandProps) {
  const { logo, text } = SIZES[size];
  const classes = cn("inline-flex items-center gap-2", className);
  const content = (
    <>
      <EthioClawLogo size={logo} />
      <span className={cn("leading-none font-semibold tracking-tight", text)}>
        EthioClaw
      </span>
    </>
  );

  return logoLink ? (
    <Link href={logoLink} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
