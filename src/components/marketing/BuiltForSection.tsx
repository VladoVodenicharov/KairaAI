import { StarField } from "./motion/StarField";

const PERSONAS = [
  {
    title: "Online stores",
    body: "Selling products online — and tired of writing product pages, emails, and posts every week.",
  },
  {
    title: "Service businesses",
    body: "Booked solid one month, quiet the next — and never sure why.",
  },
  {
    title: "Solo founders",
    body: "Wearing every hat. You need someone who just handles marketing, end to end.",
  },
  {
    title: "Small teams",
    body: "Two or three people doing the work of ten. You need leverage, not another tool.",
  },
];

export function BuiltForSection() {
  return (
    <section id="built-for" aria-labelledby="built-for-title" className="relative py-28 md:py-40">
      <StarField className="opacity-60" />
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="max-w-[820px]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium mb-6">
            Built for
          </p>
          <h2
            id="built-for-title"
            className="font-display text-[34px] sm:text-[44px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-foreground"
          >
            For the people who don't have time to be a marketer too.
          </h2>
        </div>

        <div className="mt-16 md:mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[color:var(--divider)] rounded-2xl overflow-hidden ring-1 ring-[color:var(--divider)]">
          {PERSONAS.map((p) => (
            <div key={p.title} className="bg-[color:var(--background)] p-7 md:p-8 flex flex-col gap-3">
              <h3 className="font-display text-[20px] md:text-[22px] tracking-[-0.02em] text-foreground">
                {p.title}
              </h3>
              <p className="text-[14px] leading-[1.6] text-foreground-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}