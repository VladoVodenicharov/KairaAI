import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-[10px] border border-input bg-[color:var(--surface-alt)] px-3 py-1 text-base text-foreground transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-foreground-muted hover:border-[color:var(--disabled)] hover:bg-[color:var(--surface-hover)] focus-visible:outline-none focus-visible:bg-surface focus-visible:border-[color:var(--info)] focus-visible:ring-[3px] focus-visible:ring-[color:var(--info)]/30 disabled:cursor-not-allowed disabled:bg-[color:var(--divider)] disabled:text-[color:var(--disabled)] aria-[invalid=true]:border-[color:var(--danger)] aria-[invalid=true]:focus-visible:ring-[color:var(--danger)]/25 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
