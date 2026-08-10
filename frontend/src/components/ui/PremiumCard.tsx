import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PremiumCardProps {
  children: ReactNode;
  className?: string;
  glowOnHover?: boolean;
}

export function PremiumCard({ children, className, glowOnHover = true }: PremiumCardProps) {
  return (
    <div className={cn("premium-card", className)}>
      {glowOnHover && <div className="glow-border" />}
      <div className="relative z-10 w-full h-full p-6">
        {children}
      </div>
    </div>
  );
}
