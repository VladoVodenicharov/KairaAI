const LINES = [
  "I don't know what to work on next.",
  "There's always too much to do.",
  "ChatGPT gives me answers — not a plan.",
  "I can't tell if anything's actually working.",
];

export function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-title"
      className="relative py-28 md:py-40 bg-[color:var(--surface-alt)] border-y border-[color:var(--divider)]"
    >
      <div className="max-w-[1100px] mx-auto px-6 lg:px-10">
        <h2
          id="problem-title"
          className="font-display text-[34px] sm:text-[44px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-foreground max-w-[820px]"
        >
          Running a business is hard enough.
          <br />
          <span className="text-foreground-muted">Marketing makes it worse.</span>
        </h2>

        <div className="mt-16 md:mt-20 grid grid-cols-1 md:grid-cols-2 gap-y-10 md:gap-y-14 gap-x-16 max-w-[920px]">
          {LINES.map((line) => (
            <p
              key={line}
              className="font-display text-[22px] md:text-[26px] leading-[1.35] tracking-[-0.02em] text-foreground border-l-2 border-[color:var(--accent)]/40 pl-6"
            >
              {line}
            </p>
          ))}
        </div>

        <p className="mt-20 md:mt-24 text-[14px] text-foreground-subtle italic">
          That's why we built Kaira.
        </p>
      </div>
    </section>
  );
}