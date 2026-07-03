import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-[10px] border border-input bg-[color:var(--surface-alt)] px-3 py-2 text-base text-foreground transition-colors placeholder:text-foreground-muted hover:border-[color:var(--disabled)] hover:bg-[color:var(--surface-hover)] focus-visible:outline-none focus-visible:bg-surface focus-visible:border-[color:var(--info)] focus-visible:ring-[3px] focus-visible:ring-[color:var(--info)]/30 disabled:cursor-not-allowed disabled:bg-[color:var(--divider)] disabled:text-[color:var(--disabled)] aria-[invalid=true]:border-[color:var(--danger)] aria-[invalid=true]:focus-visible:ring-[color:var(--danger)]/25 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
