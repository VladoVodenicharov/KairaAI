const ROWS: { label: string; others: string; kaira: string }[] = [
  {
    label: "What you get",
    others: "A blank page and ideas",
    kaira: "Finished work, ready to use",
  },
  {
    label: "How it decides",
    others: "You decide what to do next",
    kaira: "Kaira decides — and explains why",
  },
  {
    label: "How it speaks",
    others: "Marketing jargon",
    kaira: "Plain language about your business",
  },
  {
    label: "How it feels",
    others: "More work, more tabs",
    kaira: "Calm. One place. One next step.",
  },
];

export function DifferenceSection() {
  return (
    <section aria-labelledby="diff-title" className="relative py-28 md:py-40 bg-[color:var(--surface-alt)] border-y border-[color:var(--divider)]">
      <div className="max-w-[1100px] mx-auto px-6 lg:px-10">
        <div className="max-w-[820px]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium mb-6">
            Why Kaira is different
          </p>
          <h2
            id="diff-title"
            className="font-display text-[34px] sm:text-[44px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-foreground"
          >
            Other AI tools give you answers.
            <br />
            Kaira does the work.
          </h2>
        </div>

        <div className="mt-16 md:mt-20 rounded-2xl bg-[color:var(--background)] ring-1 ring-[color:var(--divider)] overflow-hidden">
          <div className="hidden md:grid grid-cols-12 px-8 py-5 border-b border-[color:var(--divider)] text-[11px] uppercase tracking-[0.18em] text-foreground-subtle font-medium">
            <div className="col-span-4" />
            <div className="col-span-4">Other AI tools</div>
            <div className="col-span-4 text-foreground">Kaira</div>
          </div>
          {ROWS.map((row, i) => (
            <div
              key={row.label}
              className={
                "grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-0 px-8 py-7 md:py-8 " +
                (i < ROWS.length - 1 ? "border-b border-[color:var(--divider)]" : "")
              }
            >
              <div className="md:col-span-4 text-[11px] uppercase tracking-[0.18em] md:tracking-normal md:text-[13px] text-foreground-subtle md:text-foreground-muted font-medium">
                {row.label}
              </div>
              <div className="md:col-span-4 text-[16px] leading-[1.5] text-foreground-muted line-through decoration-[color:var(--border)]">
                {row.others}
              </div>
              <div className="md:col-span-4 font-display text-[18px] md:text-[19px] leading-[1.35] tracking-[-0.015em] text-foreground">
                {row.kaira}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}