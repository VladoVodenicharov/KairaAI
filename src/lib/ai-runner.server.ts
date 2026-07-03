/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Shared AI Job Runner — a thin, opt-in abstraction over the Lovable AI
 * Gateway. It centralises the boilerplate every AI call currently repeats:
 *
 *   - LOVABLE_API_KEY lookup
 *   - gateway provider construction
 *   - `generateText` invocation
 *   - finish-reason truncation detection
 *   - 402 (credit exhausted) and 429 (rate-limit) error mapping
 *   - structured console logging for observability
 *
 * It is intentionally NON-breaking: existing direct `generateText` callers
 * keep working untouched. We are migrating ONE flow at a time
 * (`generateResource` first) to de-risk the rollout, per the foundation
 * sprint plan.
 */

export class AICreditExhaustedError extends Error {
  status = 402 as const;
  constructor(jobName: string) {
    super(
      `Lovable AI credits are exhausted (job: ${jobName}). Add credits, then retry.`,
    );
    this.name = "AICreditExhaustedError";
  }
}

export class AIRateLimitedError extends Error {
  status = 429 as const;
  constructor(jobName: string) {
    super(`Lovable AI is rate limited right now (job: ${jobName}). Please try again shortly.`);
    this.name = "AIRateLimitedError";
  }
}

export class AITruncatedError extends Error {
  status = 500 as const;
  constructor(jobName: string) {
    super(`AI response was truncated before completion (job: ${jobName}).`);
    this.name = "AITruncatedError";
  }
}

export type AIJobOptions = {
  /** Short identifier used in logs and error messages, e.g. "generateResource". */
  jobName: string;
  /** System prompt. */
  system: string;
  /** User prompt. */
  prompt: string;
  /** Gateway model id. Defaults to `google/gemini-3-flash-preview`. */
  model?: string;
  /** 0..1. Defaults to 0.4. */
  temperature?: number;
  /** Output token budget. Defaults to 6000. */
  maxOutputTokens?: number;
  /** SDK-level retries. Defaults to 1. */
  maxRetries?: number;
  /**
   * If true, throws `AITruncatedError` when finishReason === "length".
   * Defaults to true — truncated output is almost never desirable.
   */
  throwOnTruncation?: boolean;
};

export type AIJobResult = {
  text: string;
  finishReason: string | undefined;
  jobName: string;
};

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const e = error as Record<string, unknown>;
  const raw = e.status ?? e.statusCode ?? e.code;
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Run a single AI text-generation job through the Lovable Gateway with
 * uniform error handling and logging.
 *
 * Use this for any flow whose output is free-form text or Markdown.
 * For JSON output, wrap the result with the existing `extractJSON` helper
 * (a `runAIJSON` convenience will be added in a later migration pass).
 */
export async function runAIText(options: AIJobOptions): Promise<AIJobResult> {
  const {
    jobName,
    system,
    prompt,
    model = "google/gemini-3-flash-preview",
    temperature = 0.4,
    maxOutputTokens = 6000,
    maxRetries = 1,
    throwOnTruncation = true,
  } = options;

  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");

  const started = Date.now();
  try {
    const { generateText } = await import("ai");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const { text, finishReason } = await generateText({
      model: gateway(model),
      system,
      prompt,
      temperature,
      maxOutputTokens,
      maxRetries,
    });

    if (throwOnTruncation && finishReason === "length") {
      throw new AITruncatedError(jobName);
    }

    const ms = Date.now() - started;
    console.log(
      `[ai-runner] ${jobName} ok model=${model} tokens<=${maxOutputTokens} finish=${finishReason ?? "?"} ${ms}ms`,
    );
    return { text, finishReason, jobName };
  } catch (error) {
    const status = getErrorStatus(error);
    const message = getErrorMessage(error).toLowerCase();
    const ms = Date.now() - started;

    if (status === 402 || message.includes("credit")) {
      console.warn(`[ai-runner] ${jobName} credits-exhausted ${ms}ms`);
      throw new AICreditExhaustedError(jobName);
    }
    if (status === 429 || message.includes("rate limit")) {
      console.warn(`[ai-runner] ${jobName} rate-limited ${ms}ms`);
      throw new AIRateLimitedError(jobName);
    }
    console.warn(
      `[ai-runner] ${jobName} failed ${ms}ms: ${getErrorMessage(error)}`,
    );
    throw error;
  }
}