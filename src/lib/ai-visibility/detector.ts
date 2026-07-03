/**
 * Deterministic classifier for AI Visibility probe responses.
 * No AI — pure functions, unit-testable.
 */

export type Classification =
  | "cited"
  | "mentioned_recommended"
  | "mentioned_neutral"
  | "competitor_only"
  | "invisible";

export type DetectorInput = {
  answer: string;
  citations: string[];
  brandName: string;
  brandDomain?: string | null;
  competitors?: string[];
};

export type DetectorOutput = {
  classification: Classification;
  brandMentioned: boolean;
  brandCited: boolean;
  brandRecommended: boolean;
  competitorsFound: string[];
};

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function rootDomain(host: string): string {
  if (!host) return "";
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  return parts.slice(-2).join(".");
}

function containsName(haystack: string, needle: string): boolean {
  const n = normalize(needle);
  if (!n || n.length < 2) return false;
  const h = ` ${normalize(haystack)} `;
  return h.includes(` ${n} `) || h.includes(` ${n}s `) || h.includes(` ${n}'s `);
}

const RECOMMENDATION_HINTS = [
  "recommend", "top", "best", "favorite", "favourite", "great option",
  "good choice", "leading", "popular", "worth", "stand out", "standout",
  "consider", "check out", "try", "winner", "go-to", "ideal",
];

function looksRecommended(answer: string, brandName: string): boolean {
  const norm = normalize(answer);
  const n = normalize(brandName);
  if (!n) return false;
  const idx = norm.indexOf(n);
  if (idx === -1) return false;
  const window = norm.slice(Math.max(0, idx - 160), Math.min(norm.length, idx + 160));
  return RECOMMENDATION_HINTS.some((hint) => window.includes(hint));
}

export function classifyResponse(input: DetectorInput): DetectorOutput {
  const { answer, citations, brandName, brandDomain, competitors = [] } = input;

  const brandMentioned = brandName ? containsName(answer, brandName) : false;

  const targetRoot = brandDomain ? rootDomain(hostOf(brandDomain.startsWith("http") ? brandDomain : `https://${brandDomain}`)) : "";
  const brandCited = !!targetRoot && citations.some((c) => rootDomain(hostOf(c)) === targetRoot);

  const brandRecommended = brandMentioned && looksRecommended(answer, brandName);

  const competitorsFound = competitors.filter((c) => containsName(answer, c));

  let classification: Classification;
  if (brandCited) classification = "cited";
  else if (brandRecommended) classification = "mentioned_recommended";
  else if (brandMentioned) classification = "mentioned_neutral";
  else if (competitorsFound.length > 0) classification = "competitor_only";
  else classification = "invisible";

  return { classification, brandMentioned, brandCited, brandRecommended, competitorsFound };
}

export type EngineScore = {
  engine: string;
  total: number;
  citationRate: number;
  recommendationRate: number;
  mentionRate: number;
  score: number;
};

export function scoreEngine(
  engine: string,
  results: DetectorOutput[],
): EngineScore {
  const total = results.length;
  if (total === 0) {
    return { engine, total: 0, citationRate: 0, recommendationRate: 0, mentionRate: 0, score: 0 };
  }
  const cited = results.filter((r) => r.brandCited).length;
  const recommended = results.filter((r) => r.brandRecommended || r.brandCited).length;
  const mentioned = results.filter((r) => r.brandMentioned || r.brandCited).length;
  const citationRate = cited / total;
  const recommendationRate = recommended / total;
  const mentionRate = mentioned / total;
  const score = Math.round(100 * (0.45 * citationRate + 0.35 * recommendationRate + 0.20 * mentionRate));
  return { engine, total, citationRate, recommendationRate, mentionRate, score };
}

export function aggregateScore(engineScores: EngineScore[]): number {
  const probed = engineScores.filter((e) => e.total > 0);
  if (probed.length === 0) return 0;
  return Math.round(probed.reduce((s, e) => s + e.score, 0) / probed.length);
}

export function confidenceFor(probedEngines: number): "low" | "medium" | "high" {
  if (probedEngines >= 4) return "high";
  if (probedEngines >= 2) return "medium";
  return "low";
}