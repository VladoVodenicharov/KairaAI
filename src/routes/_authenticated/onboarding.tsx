import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { completeOnboarding, getCurrentBusiness } from "@/lib/app.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { KairaMark } from "@/components/KairaMark";
import { SparkOrb } from "@/components/SparkOrb";

export const Route = createFileRoute("/_authenticated/onboarding")({
  loader: async () => {
    const business = await getCurrentBusiness();
    if (business) throw redirect({ to: "/" });
    return null;
  },
  component: OnboardingPage,
});

const GOALS = [
  { id: "increase_sales", label: "Increase sales" },
  { id: "increase_traffic", label: "Increase traffic" },
  { id: "launch_product", label: "Launch a product" },
  { id: "improve_ai_visibility", label: "Improve AI visibility" },
  { id: "build_authority", label: "Build authority" },
];

const CHANNELS = [
  "Email", "Instagram", "TikTok", "Meta ads", "Google ads", "SEO", "Influencers", "Press", "Affiliate", "Podcast",
];

const BUSINESS_TYPES = ["DTC ecommerce", "Marketplace", "B2B ecommerce", "Subscription", "Services + commerce", "Other"];
const BUDGETS = ["< $1k/mo", "$1k–5k/mo", "$5k–20k/mo", "$20k–100k/mo", "$100k+/mo"];
const TEAM_SIZES = ["Just me", "2–5", "6–15", "16–50", "50+"];
const MATURITY = ["Just starting", "Some marketing in place", "Established", "Sophisticated"];
const WEBSITE_QUALITY = ["Needs rebuild", "Decent but improvable", "Strong", "Best in category"];
const SEO_MATURITY = ["None", "Basics in place", "Actively investing", "Mature program"];
const CHALLENGES = [
  "Not enough traffic", "Low conversion rate", "Weak brand awareness", "Hard to stand out",
  "Inconsistent content", "No SEO foundation", "Limited time", "Limited budget", "No measurement",
];

const STEPS = ["business", "industry", "audience", "goals", "budget", "maturity", "competition", "ai_seo", "channels"] as const;

function OnboardingPage() {
  const navigate = useNavigate();
  const completeFn = useServerFn(completeOnboarding);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [channels, setChannels] = useState<string[]>([]);
  const [businessType, setBusinessType] = useState("");
  const [productsServices, setProductsServices] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [brandPositioning, setBrandPositioning] = useState("");
  const [budget, setBudget] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [marketingMaturity, setMarketingMaturity] = useState("");
  const [websiteQuality, setWebsiteQuality] = useState("");
  const [seoMaturity, setSeoMaturity] = useState("");
  const [aiSearchOpps, setAiSearchOpps] = useState("");
  const [existingContent, setExistingContent] = useState("");
  const [challenges, setChallenges] = useState<string[]>([]);
  const [competitorsText, setCompetitorsText] = useState("");

  const toggle = (arr: string[], setArr: (v: string[]) => void, v: string) =>
    setArr(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const canAdvance = () => {
    if (step === 0) return name.trim() && website.trim() && businessType.trim();
    if (step === 1) return industry.trim() && country.trim() && productsServices.trim();
    if (step === 2) return targetAudience.trim();
    if (step === 3) return goals.length > 0;
    return true;
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const competitors = competitorsText.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
      await completeFn({
        data: {
          name, website, industry, country, goals, channels,
          business_type: businessType, products_services: productsServices,
          target_audience: targetAudience, budget, team_size: teamSize,
          marketing_maturity: marketingMaturity, current_challenges: challenges,
          competitors, website_quality: websiteQuality, seo_maturity: seoMaturity,
          ai_search_opportunities: aiSearchOpps, existing_content: existingContent,
          brand_positioning: brandPositioning,
        },
      });
      toast.success("Your strategy is ready");
      navigate({ to: "/" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
    }
  };

  if (submitting) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background px-6">
        <div className="max-w-md text-center">
          <div className="flex items-center justify-center">
            <SparkOrb size={120} />
          </div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted mt-8 mb-3">Designing your strategy</div>
          <h2 className="font-display text-[28px] leading-tight tracking-[-0.02em]">Kaira is building your 12-month marketing strategy.</h2>
          <p className="mt-4 text-[14px] text-foreground-muted leading-relaxed">
            Quarters, pillars, objectives and tasks are being designed from your business profile. This usually takes 20–40 seconds.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="px-6 py-6 border-b border-border">
        <div className="mx-auto max-w-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KairaMark className="h-5 w-5 text-accent" />
            <span className="font-display text-lg tracking-tight">Kaira<span className="text-[color:var(--dusky-blue)]">.</span></span>
          </div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-foreground-muted">
            Step {step + 1} of {STEPS.length}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-xl py-16">
          {step === 0 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Your business</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">Tell us about your store.</h1>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="name">Business name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Coffee Co." className="h-12 text-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input id="website" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="acmecoffee.com" className="h-12 text-lg" />
                </div>
                <div className="space-y-2">
                  <Label>Business type</Label>
                  <div className="flex flex-wrap gap-2">
                    {BUSINESS_TYPES.map((b) => (
                      <button key={b} onClick={() => setBusinessType(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${businessType === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Context</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">What do you sell, and where?</h1>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input id="industry" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Specialty coffee, skincare, outdoor gear…" className="h-12 text-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="United States" className="h-12 text-lg" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="products">Products / services (top 2-3)</Label>
                  <Textarea id="products" value={productsServices} onChange={(e) => setProductsServices(e.target.value)} placeholder="Single-origin coffee subscription, espresso equipment, brewing courses" className="min-h-[80px]" />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Audience & positioning</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">Who are you for?</h1>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="audience">Target audience</Label>
                  <Textarea id="audience" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder="Home baristas, 28–45, in the US and UK, who care about ethical sourcing." className="min-h-[80px]" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="positioning">Brand positioning <span className="text-foreground-muted">(optional)</span></Label>
                  <Textarea id="positioning" value={brandPositioning} onChange={(e) => setBrandPositioning(e.target.value)} placeholder="The most-trusted source for fresh, traceable single-origin coffee." className="min-h-[60px]" />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Goals</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">What matters most over the next 12 months?</h1>
                <p className="mt-3 text-sm text-muted-foreground">Pick all that apply.</p>
              </div>
              <div className="grid gap-3">
                {GOALS.map((g) => {
                  const active = goals.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      onClick={() => toggle(goals, setGoals, g.id)}
                      className={`text-left px-5 py-4 rounded-lg border transition-all ${active ? "border-primary bg-secondary text-foreground" : "border-border bg-card text-foreground hover:border-muted-foreground"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base">{g.label}</span>
                        {active && <span className="text-accent">●</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Resources</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">What can you put behind this?</h1>
              </div>
              <div className="space-y-6">
                <div>
                  <Label className="mb-3 block">Marketing budget</Label>
                  <div className="flex flex-wrap gap-2">
                    {BUDGETS.map((b) => (
                      <button key={b} onClick={() => setBudget(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${budget === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-3 block">Team size</Label>
                  <div className="flex flex-wrap gap-2">
                    {TEAM_SIZES.map((b) => (
                      <button key={b} onClick={() => setTeamSize(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${teamSize === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Maturity</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">Where are you today?</h1>
              </div>
              <div className="space-y-6">
                <div>
                  <Label className="mb-3 block">Marketing maturity</Label>
                  <div className="flex flex-wrap gap-2">
                    {MATURITY.map((b) => (
                      <button key={b} onClick={() => setMarketingMaturity(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${marketingMaturity === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-3 block">Website quality</Label>
                  <div className="flex flex-wrap gap-2">
                    {WEBSITE_QUALITY.map((b) => (
                      <button key={b} onClick={() => setWebsiteQuality(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${websiteQuality === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-3 block">SEO maturity</Label>
                  <div className="flex flex-wrap gap-2">
                    {SEO_MATURITY.map((b) => (
                      <button key={b} onClick={() => setSeoMaturity(b)} className={`px-4 py-2 rounded-full text-sm border transition-all ${seoMaturity === b ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{b}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Competition & challenges</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">What's standing in the way?</h1>
              </div>
              <div className="space-y-6">
                <div>
                  <Label className="mb-3 block">Current challenges</Label>
                  <div className="flex flex-wrap gap-2">
                    {CHALLENGES.map((c) => {
                      const active = challenges.includes(c);
                      return (
                        <button key={c} onClick={() => toggle(challenges, setChallenges, c)} className={`px-4 py-2 rounded-full text-sm border transition-all ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}>{c}</button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="competitors">Top competitors <span className="text-foreground-muted">(comma or new line)</span></Label>
                  <Textarea id="competitors" value={competitorsText} onChange={(e) => setCompetitorsText(e.target.value)} placeholder="Bluebottle, Trade Coffee, Atlas Coffee Club" className="min-h-[80px]" />
                </div>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">AI search & content</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">Your content + AI surface today.</h1>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="content">Existing content footprint</Label>
                  <Textarea id="content" value={existingContent} onChange={(e) => setExistingContent(e.target.value)} placeholder="Blog with ~15 posts, a YouTube channel with 4 videos, weekly newsletter to 2k subscribers." className="min-h-[80px]" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai">Where you think AI search could help <span className="text-foreground-muted">(optional)</span></Label>
                  <Textarea id="ai" value={aiSearchOpps} onChange={(e) => setAiSearchOpps(e.target.value)} placeholder="People often ask ChatGPT for 'best ethical coffee subscription' — we want to show up there." className="min-h-[60px]" />
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-8">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Channels</div>
                <h1 className="font-display text-4xl leading-tight tracking-[-0.02em]">Which channels do you already use?</h1>
                <p className="mt-3 text-sm text-muted-foreground">Optional. Helps us avoid recommending what you already do.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((c) => {
                  const active = channels.includes(c);
                  return (
                    <button
                      key={c}
                      onClick={() => toggle(channels, setChannels, c)}
                      className={`px-4 py-2 rounded-full text-sm border transition-all ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-muted-foreground"}`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-12 flex items-center justify-between">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0 || submitting}
              className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            >
              ← Back
            </button>
            {step < STEPS.length - 1 ? (
              <Button
                onClick={() => setStep((s) => s + 1)}
                disabled={!canAdvance()}
                className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                Continue →
              </Button>
            ) : (
              <Button
                onClick={submit}
                disabled={submitting}
                className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {submitting ? "Designing your strategy…" : "Design my strategy"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}