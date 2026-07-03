import { Link } from "@tanstack/react-router";
import { OrbitMark } from "./motion/OrbitMark";
import { StarField } from "./motion/StarField";

export function FinalCTA() {
  return (
    <section
      aria-labelledby="cta-title"
      className="relative py-28 md:py-40 bg-[color:var(--surface-alt)] text-foreground overflow-hidden"
    >
      <StarField className="opacity-70" />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 h-[640px] w-[1100px] rounded-full blur-3xl motion-halo-breathe"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--supporting) 35%, transparent), transparent 70%)",
        }}
      />
      <div className="relative max-w-[900px] mx-auto px-6 lg:px-10 text-center">
        <div className="flex justify-center">
          <OrbitMark size={40} ringOpacity={0.28} />
        </div>
        <h2
          id="cta-title"
          className="mt-8 font-display text-[40px] sm:text-[54px] md:text-[68px] leading-[1.05] tracking-[-0.035em] text-[color:var(--foreground)]"
        >
          Stop guessing.
          <br />
          Start growing.
        </h2>
        <p className="mt-7 text-[17px] md:text-[19px] leading-[1.55] text-[color:var(--foreground-muted)] max-w-[560px] mx-auto">
          Tell Kaira about your business in five minutes. Get your growth plan, your first task,
          and your first piece of finished work today.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/auth"
            className="inline-flex items-center justify-center h-12 px-7 rounded-full text-[15px] font-medium bg-[color:var(--primary)] text-[color:var(--primary-foreground)] hover:bg-[color:var(--primary-hover)] transition-colors shadow-[0_10px_28px_-12px_rgba(109,94,245,0.45)]"
          >
            Start free
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center h-12 px-6 rounded-full text-[15px] font-medium text-[color:var(--foreground-muted)] hover:text-[color:var(--foreground)] hover:bg-[color:var(--surface-hover)] transition-colors"
          >
            Sign in →
          </Link>
        </div>
        <p className="mt-6 text-[12px] text-[color:var(--foreground-subtle)]">
          No credit card · Cancel anytime
        </p>
      </div>
    </section>
  );
}