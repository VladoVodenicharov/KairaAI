import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KairaMark } from "@/components/KairaMark";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#what", label: "What you get" },
  { href: "#why", label: "Why Kaira" },
  { href: "#built-for", label: "Built for" },
];

export function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={
        "fixed top-0 inset-x-0 z-50 transition-[background,backdrop-filter,border-color] duration-300 " +
        (scrolled
          ? "bg-[color:var(--background)]/80 backdrop-blur-xl border-b border-[color:var(--divider)]"
          : "bg-transparent border-b border-transparent")
      }
    >
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2 text-foreground">
          <KairaMark className="h-5 w-5 text-[color:var(--accent)]" />
          <span className="font-display text-[17px] tracking-[-0.02em]">Kaira</span>
        </a>
        <nav className="hidden md:flex items-center gap-7">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-[13px] text-foreground-muted hover:text-foreground transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/auth"
            className="hidden sm:inline-flex items-center h-9 px-3 text-[13px] font-medium text-foreground-muted hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center h-9 px-4 rounded-full text-[13px] font-medium bg-[color:var(--primary)] text-white hover:bg-[color:var(--primary-hover)] transition-colors"
          >
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}