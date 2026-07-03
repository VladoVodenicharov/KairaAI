import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-[color:var(--primary-hover)] active:bg-[color:var(--primary-pressed)] disabled:bg-[color:var(--disabled)] disabled:text-white",
        accent:
          "bg-[color:var(--info)] text-white hover:bg-[color:var(--info-hover)] active:bg-[#3D6FCC] disabled:bg-border disabled:text-white",
        supporting:
          "bg-[color:var(--supporting)] text-white hover:bg-[color:var(--supporting-hover)] disabled:bg-[color:var(--disabled)] disabled:text-white",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-[#B91C1C]",
        outline:
          "border border-border bg-transparent text-[color:var(--supporting)] hover:bg-[color:var(--surface-hover)] hover:text-[color:var(--supporting-hover)] active:bg-[color:var(--divider)] disabled:text-[color:var(--disabled)] disabled:border-[color:var(--divider)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color:var(--surface-hover)]",
        ghost:
          "text-foreground-muted hover:bg-[color:var(--surface-hover)] hover:text-foreground active:bg-[color:var(--divider)]",
        link:
          "text-[color:var(--supporting)] underline-offset-4 hover:underline hover:text-[color:var(--supporting-hover)]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
