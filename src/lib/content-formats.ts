// Per-format content generation specs.
// Each format is now an "Execution Kit" spec: a mission-aware output that
// adapts to what the mission is actually producing — written, video,
// outreach, research, technical, or a template when data is missing.

export type KitOutputType = "written" | "video" | "outreach" | "research" | "technical" | "template";

export type ContentFormatSpec = {
  label: string;
  channel: string;
  length: string;
  structure: string;
  channelTips: string;
  seo: string;
  // Optional richer fields. When present, the generator uses these to build
  // a kit-specific prompt instead of the generic long-form prompt.
  outputType?: KitOutputType;
  sections?: string[];
  systemRules?: string;
  requiredInputs?: string[];
  forbiddenFacts?: string[];
};

export type ExecutionKitSpec = ContentFormatSpec;

// Universal — never invent these in any kit.
export const UNIVERSAL_FORBIDDEN_FACTS = [
  "Customer or company names that were not provided",
  "Testimonials, quotes, reviews, or attributed statements",
  "Statistics, percentages, revenue, ROI, conversion rates, or performance metrics",
  "Case study outcomes or before/after results",
  "Specific product specs, prices, or features that were not provided",
];

export const CONTENT_FORMAT_SPECS: Record<string, ContentFormatSpec> = {
  blog_post: {
    label: "Blog Post",
    channel: "Website",
    length: "1,200-1,800 words",
    structure:
      "SEO H1, meta description (<=160 chars), engaging intro, 5-8 H2 sections with full prose, scannable bullet lists where useful, an FAQ block (5-7 Q&As), explicit CTA, internal link suggestions, JSON-LD Article + FAQPage schema recommendations.",
    channelTips: "Long-form, value-first. Cite real entities. Apply GEO best practices for AI citation.",
    seo: "Primary keyword in H1, semantically related keywords in H2s, descriptive image alt suggestions.",
    outputType: "written",
    sections: ["Meta title", "Meta description", "H1 / Headline", "Intro hook", "5-8 H2 body sections", "FAQ block", "CTA", "Internal linking suggestions", "JSON-LD recommendations"],
  },
  buying_guide: {
    label: "Buying Guide",
    channel: "Website",
    length: "1,400-2,000 words",
    structure:
      "H1, meta description, intro framing the decision, decision criteria section, comparison table or bullet list, common mistakes, FAQ block, CTA, JSON-LD recommendations.",
    channelTips: "Decision-support. Lots of concrete criteria. Easy for AI assistants to cite.",
    seo: "Target high-intent commercial keywords. Use entity-rich language for brand and category.",
    outputType: "written",
    sections: ["Meta title", "Meta description", "H1 / Headline", "Intro framing the decision", "Decision criteria", "Comparison table", "Common mistakes", "FAQ block", "CTA", "Internal linking suggestions"],
  },
  ultimate_guide: {
    label: "Ultimate Guide",
    channel: "Website",
    length: "2,000-3,000 words",
    structure:
      "H1, meta description, intro, table of contents (anchor links), 8-12 H2 sections with H3 subsections, glossary, FAQ, CTA.",
    channelTips: "Authoritative cornerstone content. Internal-link to every related post.",
    seo: "Target a head term. Add JSON-LD Article schema.",
  },
  landing_page: {
    label: "Landing Page",
    channel: "Website",
    length: "600-900 words",
    structure:
      "Hero headline + sub, social proof bar, 3-5 benefit sections, feature/how-it-works, customer quotes, objection-handling FAQ, primary CTA repeated 2-3 times.",
    channelTips: "Conversion-first. One audience, one promise, one CTA.",
    seo: "Single intent. Optimize meta title for paid + organic.",
  },
  product_page: {
    label: "Product Page",
    channel: "Website",
    length: "400-700 words",
    structure:
      "Benefit-led H1, short hero paragraph, bullet feature list, full product description, materials/specs, sizing/fit (if applicable), shipping/returns line, 5 reusable FAQ Q&As.",
    channelTips: "Ecommerce voice. Skimmable. Address objections inline.",
    seo: "Primary product keyword + modifier. JSON-LD Product schema.",
  },
  collection_page: {
    label: "Collection Page",
    channel: "Website",
    length: "300-500 words intro + FAQ",
    structure:
      "Category H1, 2-paragraph intro establishing expertise, key buying considerations, FAQ block, internal links to filters/products.",
    channelTips: "Place copy above the fold of the grid. Make it skimmable.",
    seo: "Target category head term. Use related entities and qualifiers.",
  },
  comparison_page: {
    label: "Comparison Page",
    channel: "Website",
    length: "900-1,400 words",
    structure:
      "H1, meta description, at-a-glance comparison table, deep-dive H2 per criterion, who each option suits, honest verdict, FAQ, CTA, JSON-LD recommendations.",
    channelTips: "Honest, balanced. Earn trust and citations.",
    seo: "Target 'X vs Y' keyword.",
  },
  faq_page: {
    label: "FAQ Page",
    channel: "Website",
    length: "12 Q&As",
    structure:
      "Each Q&A: 60-100 word answer with entity-rich language, internal link suggestion. End with JSON-LD FAQPage schema scaffold.",
    channelTips: "Real shopper questions, plain-language answers.",
    seo: "Targets long-tail informational queries.",
  },
  case_study: {
    label: "Case Study",
    channel: "Website",
    length: "700-1,000 words",
    structure:
      "SEO title, meta description, customer background, challenge, solution, measurable outcomes with example metrics, pull-quote, key takeaways, CTA.",
    channelTips: "Story arc. Use real-sounding numbers and dialogue.",
    seo: "Optimize for branded + 'case study' queries.",
    outputType: "written",
    sections: ["SEO title", "Meta description", "Customer background", "Challenge", "Solution", "Outcomes", "Pull-quote", "Key takeaways", "CTA"],
    requiredInputs: ["Customer name", "Customer industry", "The challenge they faced", "What was implemented", "Measurable results", "A direct quote or testimonial"],
    forbiddenFacts: [
      "Customer names not provided",
      "Numeric outcomes (revenue, %, ROI, conversion lift) not provided",
      "Testimonials or quotes not provided",
    ],
  },
  press_release: {
    label: "Press Release",
    channel: "Outreach",
    length: "400-600 words",
    structure: "Headline, subhead, dateline, lede, 3-4 body paragraphs with one quote, boilerplate, media contact.",
    channelTips: "AP style. Newsworthy angle.",
    seo: "—",
  },
  linkedin_post: {
    label: "LinkedIn Post",
    channel: "LinkedIn",
    length: "150-250 words (~1,300 chars)",
    structure: "Strong hook line, line breaks between every 1-2 sentences, one concrete insight or story, soft CTA / question.",
    channelTips: "Authority-building, conversational. No hashtags spam — 2-3 relevant tags at end.",
    seo: "—",
  },
  linkedin_carousel: {
    label: "LinkedIn Carousel",
    channel: "LinkedIn",
    length: "8-10 slides",
    structure: "Slide 1 hook, slides 2-9 one insight per slide (title + 1-2 lines), final slide CTA. Include a 100-word post caption.",
    channelTips: "Each slide title earns the swipe. Big type, low text density.",
    seo: "—",
  },
  instagram_caption: {
    label: "Instagram Caption",
    channel: "Instagram",
    length: "100-150 words",
    structure: "Hook line, 2-3 short paragraphs, CTA, hashtag block (10-15 niche tags).",
    channelTips: "Visual-first context. First line is the hook.",
    seo: "—",
  },
  instagram_carousel: {
    label: "Instagram Carousel",
    channel: "Instagram",
    length: "7-10 slides",
    structure: "Cover with curiosity hook, value slides, final CTA slide. Include caption.",
    channelTips: "Save-worthy, educational. Cohesive visual story.",
    seo: "—",
  },
  instagram_reel_script: {
    label: "Instagram Reel Script",
    channel: "Instagram",
    length: "20-45 seconds",
    structure: "Hook (0-3s), problem (3-8s), payoff (8-25s), CTA. Include shot list + on-screen text + caption.",
    channelTips: "First second matters most.",
    seo: "—",
    outputType: "video",
    sections: ["Reel concept", "Hook (0-3s)", "Voice-over script", "Scene-by-scene breakdown", "On-screen text", "Caption", "CTA", "Suggested duration"],
    systemRules: "Do NOT produce a blog post. Output a SHORT-FORM VIDEO kit. First second matters most.",
  },
  tiktok_script: {
    label: "TikTok Script",
    channel: "TikTok",
    length: "20-45 seconds",
    structure: "Hook line, scene-by-scene breakdown (action, voiceover, on-screen text), CTA, trending sound suggestion, hashtag set.",
    channelTips: "Native, low-production feel. Pattern interrupts.",
    seo: "—",
    outputType: "video",
    sections: ["Viral concept (one-liner)", "Hook (first 2 seconds)", "Full script", "Visual ideas / scene breakdown", "On-screen text", "CTA", "Caption", "Trending sound suggestion", "Hashtag set", "Suggested duration"],
    systemRules: "Do NOT produce a blog post or written article. This is a SHORT-FORM VIDEO kit. Native, low-production TikTok voice. No corporate tone.",
  },
  youtube_short: {
    label: "YouTube Short Script",
    channel: "YouTube",
    length: "<60 seconds",
    structure: "Hook, payoff, CTA. Include title (<60 chars), description, 3-5 tags.",
    channelTips: "Loop-friendly ending. Vertical framing notes.",
    seo: "Keyword-rich title and description.",
  },
  youtube_long_script: {
    label: "YouTube Long-Form Script",
    channel: "YouTube",
    length: "6-10 minutes",
    structure: "Cold open hook, intro, 3-5 chapters with H2-style markers, B-roll suggestions, CTA. Include title, description with timestamps, 8-12 tags.",
    channelTips: "Retention-aware: re-hook every 60-90 seconds.",
    seo: "Front-load primary keyword. Add chapter markers.",
  },
  email_newsletter: {
    label: "Email Newsletter",
    channel: "Email",
    length: "300-500 words",
    structure: "Subject line (A/B alt), preview text (<=90 chars), greeting, 2-3 short sections with subheads, single CTA button line, P.S.",
    channelTips: "Conversational, one main idea.",
    seo: "—",
  },
  promotional_email: {
    label: "Promotional Email",
    channel: "Email",
    length: "150-300 words",
    structure: "Subject + preview, headline, benefit-led body, social proof line, CTA, urgency line.",
    channelTips: "One offer, one CTA.",
    seo: "—",
  },
  welcome_email: {
    label: "Welcome Email",
    channel: "Email",
    length: "200-350 words",
    structure: "Subject + preview, warm greeting, brand promise, what to expect (3 bullets), first step CTA, founder sign-off.",
    channelTips: "Set expectations. Build affinity.",
    seo: "—",
  },
  abandoned_cart_email: {
    label: "Abandoned Cart Email",
    channel: "Email",
    length: "100-200 words",
    structure: "Subject + preview, reminder line, item callout, top objection handled, CTA, optional incentive line.",
    channelTips: "Helpful, not pushy.",
    seo: "—",
  },
  podcast_outreach: {
    label: "Podcast Outreach Email",
    channel: "Outreach",
    length: "150-220 words",
    structure: "Subject + A/B alt, greeting, 2-paragraph personalised body referencing a recent episode, 3 talking points, credibility line, soft ask, sign-off, plus a 5-day follow-up.",
    channelTips: "Show you listened to the show.",
    seo: "—",
    outputType: "outreach",
    sections: [
      "Recommended podcasts (criteria — niche, audience, format)",
      "Personalized outreach email (subject + A/B alt + body)",
      "Suggested discussion topics (3-5)",
      "Follow-up email (send +5 days)",
      "Preparation checklist",
    ],
    systemRules: "Do NOT produce a blog post or case study. Output an OUTREACH KIT — recommended podcasts (described by criteria, never invent show names you cannot verify), personalized email, talking points, follow-up, and prep checklist.",
  },
  influencer_outreach: {
    label: "Influencer Outreach",
    channel: "Outreach",
    length: "DM + email pair",
    structure: "Specific compliment, why your brand fits their audience, clear gift/collab ask, low-pressure close, follow-up message.",
    channelTips: "Personal and specific. No mass-blast tone.",
    seo: "—",
    outputType: "outreach",
    sections: [
      "Recommended creator profile (audience, niche, content style)",
      "Collaboration ideas (3-5)",
      "Outreach DM",
      "Outreach email",
      "Follow-up sequence (2 messages)",
    ],
    systemRules: "Do NOT invent specific creator handles or names. Describe the ideal creator by criteria. Personal, low-pressure tone — no mass-blast wording.",
  },
  partnership_proposal: {
    label: "Partnership Proposal",
    channel: "Outreach",
    length: "300-500 words",
    structure: "Subject, intro, why we're reaching out, mutual value (3 bullets), suggested next step.",
    channelTips: "Lead with their upside.",
    seo: "—",
  },
  customer_interview_kit: {
    label: "Customer Interview Kit",
    channel: "Research",
    length: "12-15 questions",
    structure: "Intro script, questions grouped by theme (background, problem, alternatives, decision, outcome, advocacy), follow-up prompts, closing script.",
    channelTips: "Open-ended. Avoid leading questions.",
    seo: "—",
    outputType: "research",
    sections: ["Intro script", "Questions by theme", "Follow-up prompts", "Closing script"],
    systemRules: "Do NOT produce marketing copy. Output a research/interview kit only.",
  },

  // ===== Video production kits =====
  expert_review_video: {
    label: "Expert Review Video Production Kit",
    channel: "Video",
    length: "10-15 video concepts",
    structure: "Per video: expert profile, goal, audience, products, hook, full speaking script, scene-by-scene breakdown, shot list, camera + b-roll, on-screen text, CTA, duration, title, thumbnail text, platforms, repurposing.",
    channelTips: "Production-ready briefs a creative team can shoot from.",
    seo: "Each video has SEO-friendly title and description suggestions.",
    outputType: "video",
    sections: [
      "Overview (campaign rationale)",
      "For each of 10-15 videos: ## Video N — Title",
      "  - Recommended expert profile (specialty + why this expert)",
      "  - Goal of the video",
      "  - Target audience",
      "  - Products to feature",
      "  - Hook (first 5 seconds, verbatim)",
      "  - Full speaking script",
      "  - Scene-by-scene breakdown",
      "  - Shot list",
      "  - Camera suggestions",
      "  - B-roll suggestions",
      "  - On-screen text",
      "  - CTA",
      "  - Suggested duration",
      "  - Suggested title",
      "  - Suggested thumbnail text",
      "  - Recommended publishing platforms",
      "  - Repurposing recommendations",
    ],
    systemRules:
      "Do NOT generate a written case study, blog post, or article. This is a VIDEO PRODUCTION KIT. Produce 10-15 distinct expert review video concepts. Each concept must be production-ready — a creative team should be able to shoot it from the brief alone. Use real product categories and described expert profiles; do NOT invent named experts.",
    forbiddenFacts: ["Named experts (use described profiles instead)", "Numeric performance claims you cannot verify"],
  },

  instagram_reel_kit: {
    label: "Instagram Reel Kit",
    channel: "Instagram",
    length: "20-45 seconds",
    structure: "Reel concept, hook, voice-over script, scene-by-scene, caption, CTA, duration.",
    channelTips: "First second matters most. Visual-first, native.",
    seo: "—",
    outputType: "video",
    sections: ["Reel concept", "Hook (0-3s)", "Voice-over script", "Scene-by-scene breakdown", "Caption", "CTA", "Suggested duration"],
    systemRules: "Do NOT produce a blog post. Output a SHORT-FORM VIDEO kit for Instagram Reels.",
  },

  tiktok_video_kit: {
    label: "TikTok Video Kit",
    channel: "TikTok",
    length: "20-45 seconds",
    structure: "Viral concept, hook, full script, visual ideas, CTA, caption.",
    channelTips: "Native, low-production. Pattern interrupts.",
    seo: "—",
    outputType: "video",
    sections: ["Viral concept", "Hook (first 2s)", "Full script", "Visual ideas / shot list", "On-screen text", "CTA", "Caption", "Hashtag set", "Suggested duration"],
    systemRules: "Do NOT produce a blog post. Output a SHORT-FORM VIDEO kit. Native TikTok voice — no corporate tone.",
  },

  linkedin_video_kit: {
    label: "LinkedIn Video Kit",
    channel: "LinkedIn",
    length: "60-180 seconds",
    structure: "Video concept, talking points, full speaking script, CTA, duration.",
    channelTips: "Authority-building, calm and confident.",
    seo: "—",
    outputType: "video",
    sections: ["Video concept", "Talking points (3-5)", "Full speaking script", "CTA", "Suggested duration", "Caption for the post"],
    systemRules: "Do NOT produce a written article. Output a VIDEO kit for LinkedIn — talking-head, authority-building tone.",
  },

  youtube_short_kit: {
    label: "YouTube Short Kit",
    channel: "YouTube",
    length: "<60 seconds",
    structure: "Hook, payoff, CTA. Title, description, tags.",
    channelTips: "Loop-friendly. Vertical framing.",
    seo: "Keyword-rich title and description.",
    outputType: "video",
    sections: ["Concept", "Hook", "Full script", "Visual cues / shot list", "On-screen text", "CTA", "Suggested title", "Description", "Tags (3-5)"],
    systemRules: "Do NOT produce a blog post. Output a SHORT-FORM VERTICAL VIDEO kit.",
  },

  youtube_long_kit: {
    label: "YouTube Long-Form Video Kit",
    channel: "YouTube",
    length: "6-10 minutes",
    structure: "Cold open, intro, chapters with scripted prose, b-roll, CTA, title, description with timestamps, tags.",
    channelTips: "Retention-aware. Re-hook every 60-90s.",
    seo: "Front-load primary keyword. Add chapter markers.",
    outputType: "video",
    sections: ["Video concept", "Cold-open hook (first 15s, verbatim)", "Intro", "Chapter breakdown (3-5 chapters with scripted prose)", "B-roll suggestions per chapter", "CTA", "Suggested title", "Description (with timestamps)", "Tags (8-12)", "Thumbnail concept"],
    systemRules: "Do NOT produce a blog article. Output a LONG-FORM VIDEO production kit.",
  },

  // ===== Outreach =====
  podcast_outreach_kit: {
    label: "Podcast Outreach Kit",
    channel: "Outreach",
    length: "Full outreach sequence",
    structure: "Recommended podcasts by criteria, personalized email, discussion topics, follow-up, prep checklist.",
    channelTips: "Personal. Specific. Helpful.",
    seo: "—",
    outputType: "outreach",
    sections: [
      "Recommended podcasts (described by audience / format / niche criteria)",
      "Personalized outreach email (subject + A/B alt + body)",
      "Suggested discussion topics (3-5)",
      "Follow-up email (+5 days)",
      "Preparation checklist",
    ],
    systemRules: "Do NOT invent specific podcast names or hosts. Describe ideal shows by criteria. Tone is personal and specific.",
  },

  influencer_outreach_kit: {
    label: "Influencer Outreach Kit",
    channel: "Outreach",
    length: "Full outreach sequence",
    structure: "Recommended creator profiles, collaboration ideas, DM + email pair, follow-up sequence.",
    channelTips: "Personal, low-pressure.",
    seo: "—",
    outputType: "outreach",
    sections: [
      "Recommended creator profile (audience, niche, content style)",
      "Collaboration ideas (3-5 concepts)",
      "Outreach DM",
      "Outreach email",
      "Follow-up sequence (2 messages)",
    ],
    systemRules: "Do NOT invent specific creator handles. Describe the ideal creator by criteria. Personal, low-pressure tone.",
  },

  // ===== Technical =====
  technical_seo_kit: {
    label: "Technical SEO Implementation Kit",
    channel: "Implementation",
    length: "Full implementation guide",
    structure: "Implementation guide, step-by-step checklist, recommended tools, best practices, common mistakes, success criteria.",
    channelTips: "Engineering-grade clarity. No marketing copy.",
    seo: "—",
    outputType: "technical",
    sections: [
      "Goal of this implementation",
      "Interactive implementation guide (numbered steps)",
      "Step-by-step checklist",
      "Recommended tools (with what each is used for)",
      "Best practices",
      "Common mistakes",
      "Success criteria (how to verify it worked)",
    ],
    systemRules:
      "Do NOT generate marketing copy, blog posts, headlines, or CTAs. This is a TECHNICAL IMPLEMENTATION KIT for an engineer or technical SEO. Write like senior developer documentation: precise, sequential, verifiable.",
  },

  // ===== Research =====
  keyword_research_kit: {
    label: "Keyword Research Kit",
    channel: "Research",
    length: "Full keyword brief",
    structure: "Keyword clusters, search intent per cluster, long-tail opportunities, content gaps, priority keywords, next content pieces.",
    channelTips: "Decision-ready briefing for content planning.",
    seo: "—",
    outputType: "research",
    sections: [
      "Keyword clusters (named, with 5-10 keywords each)",
      "Search intent per cluster (informational / commercial / transactional)",
      "Long-tail opportunities",
      "Content gaps vs competitors",
      "Recommended priority keywords (top 5-10 with rationale)",
      "Suggested next content pieces (titles + format)",
    ],
    systemRules: "Do NOT produce a written blog post. Output a research kit only. Do not fabricate volumes or KD scores — describe relative priority instead.",
    forbiddenFacts: ["Specific search volumes, KD, or CPC numbers you cannot verify"],
  },
};

export const CONTENT_FORMAT_KEYS = Object.keys(CONTENT_FORMAT_SPECS);

export function resolveContentFormat(format: string | null | undefined): ContentFormatSpec {
  const key = (format ?? "").toLowerCase().trim();
  if (key && CONTENT_FORMAT_SPECS[key]) return CONTENT_FORMAT_SPECS[key];
  // Loose match by keyword
  if (key.includes("expert") && key.includes("review")) return CONTENT_FORMAT_SPECS.expert_review_video;
  if (key.includes("technical") && (key.includes("seo") || key.includes("audit"))) return CONTENT_FORMAT_SPECS.technical_seo_kit;
  if (key.includes("keyword")) return CONTENT_FORMAT_SPECS.keyword_research_kit;
  if (key.includes("blog")) return CONTENT_FORMAT_SPECS.blog_post;
  if (key.includes("buying")) return CONTENT_FORMAT_SPECS.buying_guide;
  if (key.includes("landing")) return CONTENT_FORMAT_SPECS.landing_page;
  if (key.includes("product")) return CONTENT_FORMAT_SPECS.product_page;
  if (key.includes("collection") || key.includes("category")) return CONTENT_FORMAT_SPECS.collection_page;
  if (key.includes("compar")) return CONTENT_FORMAT_SPECS.comparison_page;
  if (key.includes("faq")) return CONTENT_FORMAT_SPECS.faq_page;
  if (key.includes("case")) return CONTENT_FORMAT_SPECS.case_study;
  if (key.includes("press")) return CONTENT_FORMAT_SPECS.press_release;
  if (key.includes("linkedin") && key.includes("carousel")) return CONTENT_FORMAT_SPECS.linkedin_carousel;
  if (key.includes("linkedin")) return CONTENT_FORMAT_SPECS.linkedin_post;
  if (key.includes("instagram") && key.includes("reel")) return CONTENT_FORMAT_SPECS.instagram_reel_script;
  if (key.includes("instagram") && key.includes("carousel")) return CONTENT_FORMAT_SPECS.instagram_carousel;
  if (key.includes("instagram")) return CONTENT_FORMAT_SPECS.instagram_caption;
  if (key.includes("tiktok")) return CONTENT_FORMAT_SPECS.tiktok_script;
  if (key.includes("short") && key.includes("youtube")) return CONTENT_FORMAT_SPECS.youtube_short;
  if (key.includes("youtube")) return CONTENT_FORMAT_SPECS.youtube_long_script;
  if (key.includes("welcome")) return CONTENT_FORMAT_SPECS.welcome_email;
  if (key.includes("cart")) return CONTENT_FORMAT_SPECS.abandoned_cart_email;
  if (key.includes("newsletter")) return CONTENT_FORMAT_SPECS.email_newsletter;
  if (key.includes("promo")) return CONTENT_FORMAT_SPECS.promotional_email;
  if (key.includes("email")) return CONTENT_FORMAT_SPECS.email_newsletter;
  if (key.includes("podcast")) return CONTENT_FORMAT_SPECS.podcast_outreach;
  if (key.includes("influencer")) return CONTENT_FORMAT_SPECS.influencer_outreach;
  if (key.includes("partnership")) return CONTENT_FORMAT_SPECS.partnership_proposal;
  if (key.includes("interview")) return CONTENT_FORMAT_SPECS.customer_interview_kit;
  return CONTENT_FORMAT_SPECS.blog_post;
}

// Heuristic classifier — used as a safety net when AI omits task_kind.
const IMPLEMENTATION_HINTS = [
  "install", "configure", "setup", "set up", "connect", "enable", "improve speed", "core web vitals",
  "schema markup", "ga4", "search console", "internal linking", "redirect", "sitemap", "robots",
  "navigation", "site architecture", "page speed", "lighthouse", "indexing", "canonical", "ssl",
  "automation", "integrate", "audit", "fix", "migrate",
];

const RESEARCH_HINTS = [
  "find ", "discover", "research ", "identify ", "audit competitors", "competitor analysis",
  "keyword research", "trending", "opportunities", "list of", "shortlist",
];

export function inferTaskKind(title: string, description: string): "content" | "implementation" | "research" {
  const t = `${title} ${description}`.toLowerCase();
  if (IMPLEMENTATION_HINTS.some((h) => t.includes(h))) return "implementation";
  if (RESEARCH_HINTS.some((h) => t.includes(h))) return "research";
  return "content";
}

export function inferContentFormat(title: string, description: string): string {
  const t = `${title} ${description}`.toLowerCase();
  // Video production — match BEFORE generic "video" / channel rules
  if (t.includes("expert") && (t.includes("review") || t.includes("video"))) return "expert_review_video";
  if (t.includes("tiktok")) return "tiktok_video_kit";
  if (t.includes("reel")) return "instagram_reel_kit";
  if (t.includes("linkedin") && t.includes("video")) return "linkedin_video_kit";
  if (t.includes("youtube") && t.includes("short")) return "youtube_short_kit";
  if (t.includes("youtube") && (t.includes("long") || t.includes("video"))) return "youtube_long_kit";
  if (t.includes("video")) return "expert_review_video";
  // Technical implementation kits
  if (t.includes("technical seo") || t.includes("core web vitals") || t.includes("schema markup") ||
      t.includes("page speed") || t.includes("crawl") || t.includes("indexing") || t.includes("sitemap") ||
      t.includes("robots.txt") || t.includes("canonical") || t.includes("redirect")) return "technical_seo_kit";
  // Keyword research
  if (t.includes("keyword")) return "keyword_research_kit";
  // Outreach kits
  if (t.includes("podcast") && (t.includes("outreach") || t.includes("pitch") || t.includes("guest"))) return "podcast_outreach_kit";
  if (t.includes("podcast")) return "podcast_outreach_kit";
  if (t.includes("influencer")) return "influencer_outreach_kit";

  if (t.includes("instagram")) return "instagram_caption";
  if (t.includes("linkedin")) return "linkedin_post";
  if (t.includes("welcome email")) return "welcome_email";
  if (t.includes("abandoned cart")) return "abandoned_cart_email";
  if (t.includes("newsletter")) return "email_newsletter";
  if (t.includes("promo") && t.includes("email")) return "promotional_email";
  if (t.includes("email")) return "email_newsletter";
  if (t.includes("partnership")) return "partnership_proposal";
  if (t.includes("press release")) return "press_release";
  if (t.includes("case study")) return "case_study";
  if (t.includes("comparison")) return "comparison_page";
  if (t.includes("faq")) return "faq_page";
  if (t.includes("buying guide")) return "buying_guide";
  if (t.includes("ultimate guide")) return "ultimate_guide";
  if (t.includes("landing page")) return "landing_page";
  if (t.includes("product page") || t.includes("product description")) return "product_page";
  if (t.includes("collection") || t.includes("category page")) return "collection_page";
  return "blog_post";
}

export function channelFromFormat(format: string): string {
  return resolveContentFormat(format).channel;
}

// Data-sufficiency check. Looks at the business profile for keywords/phrases
// that satisfy each requiredInput. Returns the inputs that look missing.
export function detectMissingInputs(
  spec: ContentFormatSpec,
  business: Record<string, unknown>,
): string[] {
  if (!spec.requiredInputs?.length) return [];
  const haystack = [
    business.name, business.products_services, business.target_audience,
    business.brand_positioning, business.existing_content, business.competitors,
  ]
    .map((v) => (Array.isArray(v) ? v.join(" ") : String(v ?? "")))
    .join(" ")
    .toLowerCase();
  const missing: string[] = [];
  for (const req of spec.requiredInputs) {
    const tokens = req.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const hit = tokens.some((t) => haystack.includes(t));
    if (!hit) missing.push(req);
  }
  return missing;
}