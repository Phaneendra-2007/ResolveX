import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface ResolveXLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  className?: string;
}

export function ResolveXLogo({
  href = "/",
  size = "md",
  inverted = false,
  className,
}: ResolveXLogoProps) {
  const iconBoxSizes = {
    sm: "h-8 w-8 rounded-lg",
    md: "h-9 w-9 rounded-xl",
    lg: "h-11 w-11 rounded-xl",
  };
  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };
  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative inline-flex items-center justify-center bg-gradient-to-br from-[#0B1730] via-[#162B56] to-[#2563EB] text-white shadow-sm",
          iconBoxSizes[size]
        )}
      >
        <ShieldCheck className={iconSizes[size]} strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#F97316] ring-2 ring-white" />
      </span>
      <span
        className={cn(
          "font-extrabold tracking-tight",
          textSizes[size],
          inverted ? "text-white" : "text-[#0B1730]"
        )}
      >
        Resolve<span className="text-[#F97316]">X</span>
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
