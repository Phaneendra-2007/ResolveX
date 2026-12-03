import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#2563EB] text-white shadow-sm hover:bg-[#1D4ED8] active:scale-[0.99]",
        accent:
          "bg-[#F97316] text-white shadow-sm hover:bg-[#EA580C] active:scale-[0.99]",
        navy:
          "bg-[#0B1730] text-white shadow-sm hover:bg-[#162647] active:scale-[0.99]",
        outline:
          "border border-[#CBD5E1] bg-white text-[#0B1730] hover:bg-[#F1F5F9] active:scale-[0.98]",
        secondary:
          "bg-[#F1F5F9] text-[#0B1730] hover:bg-[#E2E8F0] active:scale-[0.98]",
        ghost: "text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B1730] active:scale-[0.98]",
        destructive:
          "bg-[#DC2626] text-white shadow-sm hover:bg-[#B91C1C] active:scale-[0.98]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
