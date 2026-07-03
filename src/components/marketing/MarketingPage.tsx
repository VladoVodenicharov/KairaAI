import { useEffect } from "react";
import { MarketingNav } from "./MarketingNav";
import { Hero } from "./Hero";
import { ProblemSection } from "./ProblemSection";
import { WhyKairaExists } from "./WhyKairaExists";
import { ProductStory } from "./ProductStory";
import { OutcomeCards } from "./OutcomeCards";
import { DifferenceSection } from "./DifferenceSection";
import { BuiltForSection } from "./BuiltForSection";
import { FinalCTA } from "./FinalCTA";
import { MarketingFooter } from "./MarketingFooter";
import { CurlDivider } from "./motion/CurlDivider";

/**
 * Brand discipline:
 * The product name is always "Kaira" — never "Lume", "Lumen", "Northstar",
 * or any other variant. When regenerating product mockup images for this
 * page, lock the sidebar wordmark to "Kaira" and the 8-point star logo.
 */

export function MarketingPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "Kaira — Your marketing, done for you.";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[color:var(--background)] text-foreground antialiased">
      <MarketingNav />
      <main>
        <Hero />
        <CurlDivider variant="right" />
        <ProblemSection />
        <CurlDivider variant="left" />
        <WhyKairaExists />
        <ProductStory />
        <CurlDivider variant="right" />
        <OutcomeCards />
        <DifferenceSection />
        <CurlDivider variant="left" />
        <BuiltForSection />
        <FinalCTA />
      </main>
      <MarketingFooter />
    </div>
  );
}