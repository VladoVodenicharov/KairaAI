/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Engine adapters: each probe queries a real AI search assistant and
 * returns a normalized { answer, citations } shape.
 *
 * - ChatGPT  → OpenAI Responses API with `web_search` tool (OPENAI_API_KEY)
 * - Claude   → Anthropic Messages API with `web_search` tool (ANTHROPIC_API_KEY)
 * - Perplexity → Perplexity Chat Completions, sonar-pro (PERPLEXITY_API_KEY)
 * - Gemini   → Google Generative Language API with Google Search grounding (GEMINI_API_KEY)
 *
 * If a key is missing, that engine is skipped (returns null at caller).
 * We never fake an answer.
 */

export type EngineId = "chatgpt" | "claude" | "perplexity" | "gemini";

export type ProbeResult = {
  engine: EngineId;
  answer: string;
  citations: string[];
  latencyMs: number;
};

const TIMEOUT_MS = 25_000;

function withTimeout<T>(p: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Engine timed out")), ms);
    p.then((v) => { clearTimeout(timer); resolve(v); }).catch((e) => { clearTimeout(timer); reject(e); });
  });
}

export function engineKeys(): Record<EngineId, string | undefined> {
  return {
    chatgpt: process.env.OPENAI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
    perplexity: process.env.PERPLEXITY_API_KEY,
    gemini: process.env.GEMINI_API_KEY,
  };
}

export function availableEngines(): EngineId[] {
  const keys = engineKeys();
  return (Object.keys(keys) as EngineId[]).filter((e) => !!keys[e]);
}

// ---------- ChatGPT (OpenAI Responses API + web_search) ----------
async function probeChatGPT(prompt: string): Promise<ProbeResult> {
  const key = process.env.OPENAI_API_KEY!;
  const started = Date.now();
  const res = await withTimeout(fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      input: prompt,
      tools: [{ type: "web_search" }],
    }),
  }));
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  const answer: string = data.output_text
    ?? (Array.isArray(data.output)
      ? data.output.flatMap((o: any) => Array.isArray(o.content) ? o.content : [])
          .filter((c: any) => c?.type === "output_text").map((c: any) => c?.text ?? "").join("\n")
      : "");
  const citations: string[] = [];
  const walk = (n: any) => {
    if (!n) return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (typeof n === "object") {
      if (typeof n.url === "string") citations.push(n.url);
      Object.values(n).forEach(walk);
    }
  };
  walk(data.output);
  return { engine: "chatgpt", answer: String(answer || ""), citations: dedupe(citations), latencyMs: Date.now() - started };
}

// ---------- Claude (Anthropic + web_search tool) ----------
async function probeClaude(prompt: string): Promise<ProbeResult> {
  const key = process.env.ANTHROPIC_API_KEY!;
  const started = Date.now();
  const res = await withTimeout(fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-sonnet-latest",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3 }],
    }),
  }));
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  const parts: any[] = Array.isArray(data.content) ? data.content : [];
  const answer = parts.filter((p) => p?.type === "text").map((p) => p.text ?? "").join("\n");
  const citations: string[] = [];
  for (const part of parts) {
    if (Array.isArray(part?.citations)) {
      part.citations.forEach((c: any) => { if (typeof c?.url === "string") citations.push(c.url); });
    }
    if (part?.type === "web_search_tool_result" && Array.isArray(part.content)) {
      part.content.forEach((r: any) => { if (typeof r?.url === "string") citations.push(r.url); });
    }
  }
  return { engine: "claude", answer: String(answer || ""), citations: dedupe(citations), latencyMs: Date.now() - started };
}

// ---------- Perplexity (sonar-pro) ----------
async function probePerplexity(prompt: string): Promise<ProbeResult> {
  const key = process.env.PERPLEXITY_API_KEY!;
  const started = Date.now();
  const res = await withTimeout(fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: "sonar-pro",
      messages: [
        { role: "system", content: "Answer the user's question with sources, as you normally would for someone researching products." },
        { role: "user", content: prompt },
      ],
    }),
  }));
  if (!res.ok) throw new Error(`Perplexity ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  const answer = data?.choices?.[0]?.message?.content ?? "";
  const citations: string[] = Array.isArray(data?.citations) ? data.citations.filter((c: any) => typeof c === "string") : [];
  return { engine: "perplexity", answer, citations: dedupe(citations), latencyMs: Date.now() - started };
}

// ---------- Gemini (Google Search grounding) ----------
async function probeGemini(prompt: string): Promise<ProbeResult> {
  const key = process.env.GEMINI_API_KEY!;
  const started = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
  const res = await withTimeout(fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
    }),
  }));
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  const cand = data?.candidates?.[0];
  const answer = cand?.content?.parts?.map((p: any) => p?.text ?? "").join("\n") ?? "";
  const citations: string[] = [];
  const chunks = cand?.groundingMetadata?.groundingChunks ?? cand?.grounding_metadata?.grounding_chunks ?? [];
  for (const c of chunks) {
    const u = c?.web?.uri ?? c?.web?.url;
    if (typeof u === "string") citations.push(u);
  }
  return { engine: "gemini", answer, citations: dedupe(citations), latencyMs: Date.now() - started };
}

function dedupe(arr: string[]): string[] {
  return Array.from(new Set(arr.filter(Boolean)));
}

export async function probe(engine: EngineId, prompt: string): Promise<ProbeResult> {
  switch (engine) {
    case "chatgpt": return probeChatGPT(prompt);
    case "claude": return probeClaude(prompt);
    case "perplexity": return probePerplexity(prompt);
    case "gemini": return probeGemini(prompt);
  }
}