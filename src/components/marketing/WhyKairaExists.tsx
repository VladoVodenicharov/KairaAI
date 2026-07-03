export function WhyKairaExists() {
  return (
    <section id="why" aria-labelledby="why-title" className="relative py-28 md:py-40">
      <div className="max-w-[1100px] mx-auto px-6 lg:px-10">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium mb-6">
          Why Kaira exists
        </p>
        <h2
          id="why-title"
          className="font-display text-[32px] sm:text-[42px] md:text-[52px] leading-[1.08] tracking-[-0.03em] text-foreground max-w-[920px]"
        >
          We built Kaira so every business gets the help
          only big companies could afford.
        </h2>

        <div className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-20 max-w-[1000px]">
          <p className="text-[17px] md:text-[18px] leading-[1.65] text-foreground-muted">
            Every owner deserves someone who actually understands their business,
            decides what matters, and gets the work done — not another tool that
            hands them a blank page and wishes them luck.
          </p>
          <p className="text-[17px] md:text-[18px] leading-[1.65] text-foreground-muted">
            So Kaira is built around one idea: <span className="text-foreground">clarity beats effort</span>.
            One plan. One next step. The work already done.
          </p>
        </div>

        <div className="mt-16 md:mt-24 border-t border-[color:var(--divider)]">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[color:var(--divider)]">
            {[
              "Understands your business.",
              "Decides what matters.",
              "Does the work for you.",
            ].map((line) => (
              <p
                key={line}
                className="font-display text-[20px] md:text-[22px] leading-[1.3] tracking-[-0.02em] text-foreground py-8 md:py-10 md:px-10 first:md:pl-0 last:md:pr-0"
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        <p className="mt-16 md:mt-20 text-[14px] text-foreground-subtle italic">
          Here's what that looks like.
        </p>
      </div>
    </section>
  );
}