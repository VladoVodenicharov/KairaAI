import { Link } from "@tanstack/react-router";
import { KairaMark } from "@/components/KairaMark";

export function MarketingFooter() {
  return (
    <footer className="py-12 md:py-16 border-t border-[color:var(--divider)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-2 text-foreground">
          <KairaMark className="h-5 w-5 text-[color:var(--accent)]" />
          <span className="font-display text-[17px] tracking-[-0.02em]">Kaira</span>
          <span className="ml-3 text-[12px] text-foreground-subtle">Your marketing, done for you.</span>
        </div>
        <div className="flex items-center gap-6 text-[13px] text-foreground-muted">
          <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
          <a href="#what" className="hover:text-foreground transition-colors">What you get</a>
          <Link to="/auth" className="hover:text-foreground transition-colors">Sign in</Link>
        </div>
      </div>
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 mt-8 text-[12px] text-foreground-subtle">
        © {new Date().getFullYear()} Kaira. All rights reserved.
      </div>
    </footer>
  );
}