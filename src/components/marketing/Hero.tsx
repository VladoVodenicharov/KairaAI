import { Link } from "@tanstack/react-router";
import heroProduct from "@/assets/marketing/hero-product.jpg";
import { AppFrame } from "./AppFrame";
import { StarField } from "./motion/StarField";
import { OrbitMark } from "./motion/OrbitMark";

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="relative pt-32 md:pt-40 pb-20 md:pb-28 overflow-hidden">
      {/* Drifting 8-point star field + breathing lavender halo */}
      <StarField className="opacity-90" />
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[640px] w-[1100px] rounded-full blur-3xl motion-halo-breathe"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--accent) 18%, transparent), transparent 70%)",
        }}
      />
      <div className="relative max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="text-center max-w-[920px] mx-auto">
          <div className="inline-flex items-center gap-3 mb-6 motion-fade-in">
            <OrbitMark size={22} />
            <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium">
              Someone who runs your marketing for you
            </p>
          </div>
          <h1
            id="hero-title"
            className="font-display text-[44px] sm:text-[60px] md:text-[76px] leading-[1.02] tracking-[-0.035em] text-foreground motion-rise"
          >
            Finally know what to do
            <br className="hidden sm:block" />
            <span className="text-[color:var(--accent)]"> next</span> to grow your business.
          </h1>
          <p className="mt-7 md:mt-8 text-[17px] md:text-[19px] leading-[1.55] text-foreground-muted max-w-[640px] mx-auto motion-fade-in">
            Kaira learns your business, gives you a plan, and writes everything you need —
            so you can stop guessing and start growing.
          </p>
          <div className="mt-9 md:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 motion-fade-in">
            <Link
              to="/auth"
              className="inline-flex items-center justify-center h-12 px-7 rounded-full text-[15px] font-medium bg-[color:var(--primary)] text-white hover:bg-[color:var(--primary-hover)] transition-colors shadow-[0_10px_30px_-12px_rgba(75,0,130,0.5)]"
            >
              Start free
            </Link>
            <a
              href="#how"
              className="inline-flex items-center justify-center h-12 px-6 rounded-full text-[15px] font-medium text-foreground hover:bg-[color:var(--surface-hover)] transition-colors"
            >
              See how it works →
            </a>
          </div>
          <p className="mt-6 text-[12px] text-foreground-subtle">
            For small businesses · online stores · service businesses · solo founders
          </p>
        </div>

        <div className="mt-16 md:mt-24 max-w-[1080px] mx-auto motion-fade-in">
          <AppFrame className="motion-breathe">
            <img
              src={heroProduct}
              alt="Kaira showing the one thing to do next today"
              width={1600}
              height={1024}
              className="block w-full h-auto"
            />
          </AppFrame>
        </div>

        <p className="mt-16 md:mt-24 text-center text-[14px] text-foreground-subtle italic">
          But first — here's why most owners stay stuck.
        </p>
      </div>
    </section>
  );
}