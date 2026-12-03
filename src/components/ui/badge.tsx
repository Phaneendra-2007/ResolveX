import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]",
        accent: "bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]",
        navy: "bg-[#0B1730] text-white",
        success: "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]",
        warning: "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]",
        destructive: "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]",
        neutral: "bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
