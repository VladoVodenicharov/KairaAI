import step1 from "@/assets/marketing/step-1-profile.jpg";
import step2 from "@/assets/marketing/step-2-today.jpg";
import step3 from "@/assets/marketing/step-3-plan.jpg";
import step5 from "@/assets/marketing/step-5-write.jpg";
import step6 from "@/assets/marketing/step-6-publish.jpg";
import step7 from "@/assets/marketing/step-7-success.jpg";
import heroProduct from "@/assets/marketing/hero-product.jpg";
import { AppFrame } from "./AppFrame";
import { useReveal } from "./useReveal";
import { StarField } from "./motion/StarField";
import { KairaMark } from "@/components/KairaMark";

type Step = {
  n: string;
  caption: string;
  alt: string;
  src: string;
  variant?: "frame" | "bleed";
};

const STEPS: Step[] = [
  {
    n: "01",
    caption: "Tell Kaira about your business.",
    alt: "Onboarding form asking about the business",
    src: step1,
  },
  {
    n: "02",
    caption: "Kaira learns where you are today.",
    alt: "Calm overview of the business today",
    src: step2,
  },
  {
    n: "03",
    caption: "You get your personal growth plan.",
    alt: "A short, focused growth plan with numbered priorities",
    src: step3,
  },
  {
    n: "04",
    caption: "Every day, one clear thing to do.",
    alt: "Today's single most important thing to do",
    src: heroProduct,
  },
  {
    n: "05",
    caption: "Kaira writes everything you need.",
    alt: "Kaira writing an email for the business",
    src: step5,
  },
  {
    n: "06",
    caption: "You publish.",
    alt: "A finished email ready to send",
    src: step6,
  },
];

function StoryRow({ step, index }: { step: Step; index: number }) {
  const { ref, seen } = useReveal<HTMLDivElement>({ threshold: 0.2 });
  const reversed = index % 2 === 1;
  return (
    <div
      ref={ref}
      className={
        "relative grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center transition-all duration-700 ease-out " +
        (seen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6")
      }
    >
      <div className={"md:col-span-4 " + (reversed ? "md:order-2 md:pl-6" : "md:pr-6")}>
        <div className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--foreground-subtle)] font-medium">
          Step {step.n}
        </div>
        <h3 className="mt-3 font-display text-[26px] md:text-[32px] leading-[1.2] tracking-[-0.025em] text-[color:var(--foreground)]">
          {step.caption}
        </h3>
      </div>
      <div className={"md:col-span-8 " + (reversed ? "md:order-1" : "")}>
        <AppFrame>
          <img
            src={step.src}
            alt={step.alt}
            width={1600}
            height={1024}
            loading="lazy"
            className="block w-full h-auto"
          />
        </AppFrame>
      </div>
    </div>
  );
}

function SuccessFrame() {
  const { ref, seen } = useReveal<HTMLDivElement>({ threshold: 0.3 });
  return (
    <div
      ref={ref}
      className={
        "relative mt-24 md:mt-32 transition-all duration-1000 ease-out " +
        (seen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8")
      }
    >
      <div className="text-center text-[11px] uppercase tracking-[0.22em] text-[color:var(--foreground-subtle)] font-medium mb-10">
        And then
      </div>
      <div className="max-w-[1080px] mx-auto rounded-2xl overflow-hidden ring-1 ring-[color:var(--border)] shadow-[0_24px_60px_-20px_rgba(109,94,245,0.22)]">
        <img
          src={step7}
          alt="More customers. Steady growth. A business you're proud of."
          width={1600}
          height={1024}
          loading="lazy"
          className="block w-full h-auto"
        />
      </div>
    </div>
  );
}

export function ProductStory() {
  return (
    <section
      id="how"
      aria-labelledby="story-title"
      className="relative py-28 md:py-40 bg-[color:var(--surface-alt)] text-foreground overflow-hidden"
    >
      {/* Soft accent halos */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/4 -left-40 h-[520px] w-[520px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--supporting) 45%, transparent), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 -right-40 h-[480px] w-[480px] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--pastel-pink) 70%, transparent), transparent 70%)",
        }}
      />
      <StarField className="opacity-50" />

      <div className="relative max-w-[1200px] mx-auto px-6 lg:px-10">
        <div className="max-w-[860px]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[color:var(--accent)] font-medium mb-6">
            How it works
          </p>
          <h2
            id="story-title"
            className="font-display text-[34px] sm:text-[44px] md:text-[56px] leading-[1.05] tracking-[-0.03em] text-[color:var(--foreground)]"
          >
            From a blank page to a business that keeps growing — in a single, simple flow.
          </h2>
        </div>

        <div className="mt-20 md:mt-28 space-y-24 md:space-y-32 relative">
          {/* Connecting line */}
          <div
            aria-hidden
            className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[color:var(--border)] to-transparent -translate-x-1/2"
          />
          {/* Star anchors on the connecting line, one per step */}
          {STEPS.map((_, i) => (
            <span
              key={`anchor-${i}`}
              aria-hidden
              className="hidden md:block absolute left-1/2 -translate-x-1/2 text-[color:var(--accent)] motion-spark-bloom"
              style={{
                top: `calc(${(i + 0.5) * (100 / STEPS.length)}% )`,
                width: 14,
                height: 14,
                animationDelay: `${i * 250}ms`,
              }}
            >
              <KairaMark className="h-full w-full" />
            </span>
          ))}
          {STEPS.map((s, i) => (
            <StoryRow key={s.n} step={s} index={i} />
          ))}
        </div>

        <SuccessFrame />

        <p className="mt-20 md:mt-24 text-center text-[14px] text-[color:var(--foreground-muted)] italic">
          And here's everything your business gets from it.
        </p>
      </div>
    </section>
  );
}