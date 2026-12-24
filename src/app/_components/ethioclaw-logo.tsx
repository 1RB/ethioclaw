import { AgentMark } from "~/components/core/agent-mark";

interface EthioClawLogoProps {
  size?: number;
  className?: string;
}

export function EthioClawLogo({ size = 40, className }: EthioClawLogoProps) {
  return <AgentMark size={size} className={className} />;
}
