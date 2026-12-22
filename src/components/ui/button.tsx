import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-blush focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-blush text-abyss shadow-[0_10px_28px_-6px_rgba(255,201,181,0.45)] hover:bg-cream",
        secondary:
          "glass-surface text-cream hover:border-blush/45 hover:bg-blush/15",
        ghost:
          "text-cream/85 hover:text-cream hover:bg-blush/10",
        outline:
          "border border-blush/30 bg-transparent text-cream hover:border-blush/60 hover:bg-blush/10",
        coral:
          "bg-coral text-abyss shadow-[0_10px_28px_-6px_rgba(239,107,114,0.45)] hover:bg-blush",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10",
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
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
