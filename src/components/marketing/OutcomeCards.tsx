import { KairaMark } from "@/components/KairaMark";

type Outcome = {
  title: string;
  body: string;
  examples: string[];
};

const OUTCOMES: Outcome[] = [
  {
    title: "Get found by new customers",
    body: "Show up when people search — on Google, on ChatGPT, on social.",
    examples: ["Search-ready website pages", "Helpful blog posts", "Product descriptions that sell"],
  },
  {
    title: "Bring customers back",
    body: "Stay in touch in a way that feels personal, not pushy.",
    examples: ["Welcome emails", "Monthly newsletters", "Back-in-stock messages"],
  },
  {
    title: "Look bigger than you are",
    body: "Show up with the polish of a brand ten times your size.",
    examples: ["Social posts", "Launch announcements", "Brand voice that stays consistent"],
  },
  {
    title: "Make smarter decisions",
    body: "Stop guessing what to work on. Kaira tells you — and explains why.",
    examples: ["A focused growth plan", "One clear thing to do today", "Honest progress check-ins"],
  },
];

export function OutcomeCards() {
  return (
    <section id="what" aria-labelledby="what-title" className="relative py-28 md:py-40">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="max-w-[820px]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium mb-6">
            What you get
          </p>
          <h2
            id="what-title"
            className="font-display text-[34px] sm:text-[44px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-foreground"
          >
            Everything your business needs to grow — already done.
          </h2>
          <p className="mt-6 text-[17px] md:text-[18px] leading-[1.6] text-foreground-muted max-w-[640px]">
            Not templates. Not prompts. Finished work, written for your business,
            ready to use today.
          </p>
        </div>

        <div className="mt-16 md:mt-20 grid grid-cols-1 md:grid-cols-2 gap-px bg-[color:var(--divider)] rounded-2xl overflow-hidden ring-1 ring-[color:var(--divider)]">
          {OUTCOMES.map((o) => (
            <article
              key={o.title}
              className="bg-[color:var(--background)] p-8 md:p-10 flex flex-col gap-4"
            >
              <h3 className="font-display text-[24px] md:text-[28px] leading-[1.2] tracking-[-0.025em] text-foreground">
                {o.title}
              </h3>
              <p className="text-[15px] leading-[1.6] text-foreground-muted">{o.body}</p>
              <ul className="mt-2 space-y-2">
                {o.examples.map((ex) => (
                  <li key={ex} className="flex items-start gap-2.5 text-[14px] text-foreground">
                    <KairaMark
                      aria-hidden
                      className="mt-1 h-3 w-3 text-[color:var(--accent)] shrink-0"
                    />
                    {ex}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}