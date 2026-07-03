import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  inferContentFormat,
  resolveContentFormat,
  detectMissingInputs,
  UNIVERSAL_FORBIDDEN_FACTS,
} from "./content-formats";
import {
  RESOURCE_TYPES,
  type ResourceType,
  normalizeResourceType,
} from "./resource-types";
import { loadActiveBusinessId, requireActiveBusiness } from "./business.server";
import { runAIText } from "./ai-runner.server";

/**
 * Resources domain — Execution Kit generation and CRUD.
 *
 * Extracted verbatim from `app.functions.ts` as part of the foundation
 * sprint. Behaviour is unchanged; see git history for the original
 * monolithic implementation. The two infrastructure swaps already
 * landed before this extraction:
 *   - business lookups go through `business.server`
 *   - AI calls go through `ai-runner.server`
 */

export const generateResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        type: z.enum(RESOURCE_TYPES).optional(),
        taskId: z.string().uuid().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const business = await requireActiveBusiness(supabase, userId);

    let taskContext = "";
    let inferredType: ResourceType | null = null;
    let taskTitle = "";
    let contentFormatKey: string | null = null;
    let channelHint: string | null = null;
    if (data.taskId) {
      const { data: task } = await supabase
        .from("tasks")
        .select("title,description,why,category,resource_type,content_format,channel,task_kind")
        .eq("id", data.taskId)
        .maybeSingle();
      if (task) {
        taskTitle = task.title ?? "";
        taskContext = `\n\nThis deliverable belongs to the mission: "${task.title}".\nMission description: ${task.description}\nWhy it matters: ${task.why}`;
        contentFormatKey = (task.content_format as string | null) ?? inferContentFormat(task.title ?? "", task.description ?? "");
        channelHint = (task.channel as string | null) ?? null;
        if (!data.type) {
          inferredType = normalizeResourceType(task.resource_type);
          if (!inferredType) {
            const cat = String(task.category ?? "");
            inferredType =
              cat === "content" ? "blog_series" :
              cat === "ai_visibility" ? "faq" :
              cat === "trust" ? "case_study" :
              cat === "authority" ? "podcast_outreach" :
              "comparison_page";
          }
        }
      }
    }

    const finalType: ResourceType = data.type ?? inferredType ?? "buying_guide";
    // Reserved for future per-type post-processing; intentionally kept to
    // mirror the original implementation while we phase in the split.
    void finalType;

    const spec = resolveContentFormat(contentFormatKey);
    const outputType = spec.outputType ?? "written";
    const missingInputs = detectMissingInputs(spec, business as Record<string, unknown>);
    const kitMode: "complete" | "template" = missingInputs.length > 0 ? "template" : "complete";
    const sectionList = (spec.sections ?? []).map((s) => `- ${s}`).join("\n") ||
      `- Follow this structure: ${spec.structure}`;
    const kitSystemRules = spec.systemRules ?? "";
    const forbiddenFacts = [...UNIVERSAL_FORBIDDEN_FACTS, ...(spec.forbiddenFacts ?? [])]
      .map((s) => `- ${s}`).join("\n");

    const tokenBudget = outputType === "video" || spec.label.toLowerCase().includes("expert review") ? 12000 : 8000;

    const systemPrompt = `You are a senior ecommerce growth strategist building EXECUTION KITS — everything required to complete a marketing mission.

CORE RULE: The mission defines the output. Not the AI. Identify what the user is actually trying to PRODUCE, then generate the exact assets they need to execute it. Never default to a written article when the mission calls for a video kit, outreach sequence, technical guide, or research brief.

This kit's output type is: ${outputType.toUpperCase()}.
${kitSystemRules ? `\nMission-specific rules:\n${kitSystemRules}\n` : ""}
NEVER fabricate or invent the following — leave a clearly labeled placeholder instead:
${forbiddenFacts}

${kitMode === "template"
  ? `MODE: TEMPLATE. Required inputs are missing from the business profile. Generate a structured, professional template. Wherever a missing input belongs, write a labeled placeholder in this exact format: [[ Placeholder: <name of input> ]]. Do not invent values for the placeholders.
Missing inputs to leave as placeholders:\n${missingInputs.map((m) => `- ${m}`).join("\n")}`
  : `MODE: COMPLETE. Generate the fully production-ready kit. Use the business profile below. Do NOT use placeholder brackets.`}

Use clean Markdown. Tone: confident, practical, calm. No AI cliches, no fluff.`;

    const userPrompt = `Business: ${business.name}
Website: ${business.website ?? ""}
Industry: ${business.industry}
Country: ${business.country}
Goals: ${(business.goals ?? []).join(", ")}
Channels: ${(business.channels ?? []).join(", ") || "(none reported)"}
Products / services: ${(business as Record<string, unknown>).products_services ?? "(not specified)"}
Target audience: ${(business as Record<string, unknown>).target_audience ?? "(not specified)"}
Brand positioning: ${(business as Record<string, unknown>).brand_positioning ?? "(not specified)"}

EXECUTION KIT: ${spec.label}
Channel: ${spec.channel}${channelHint && channelHint !== spec.channel ? ` (also targeting ${channelHint})` : ""}
Scope: ${spec.length}
Channel-native voice: ${spec.channelTips}
${spec.seo && spec.seo !== "—" ? `SEO guidance: ${spec.seo}` : ""}
${taskContext}

REQUIRED SECTIONS (produce every one, in order, as Markdown H2/H3 sections):
${sectionList}

Output the complete Execution Kit in clean Markdown now. Begin directly with the kit title (H1) — no preamble, no meta commentary about being an AI.`;

    const { text } = await runAIText({
      jobName: "generateResource",
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: tokenBudget,
      temperature: 0.5,
      throwOnTruncation: true,
    });

    const { data: resource, error } = await supabase
      .from("resources")
      .insert({
        business_id: business.id,
        task_id: data.taskId ?? null,
        type: finalType,
        title: taskTitle || spec.label,
        content: text,
        kit_mode: kitMode,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return resource;
  });

export const getResources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const business = await loadActiveBusinessId(supabase, userId);
    if (!business) return [];
    const { data } = await supabase
      .from("resources")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false });
    return data ?? [];
  });

export const getTaskDeliverables = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ taskId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("resources")
      .select("*")
      .eq("task_id", data.taskId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const updateResourceContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ resourceId: z.string().uuid(), content: z.string() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("resources")
      .update({ content: data.content })
      .eq("id", data.resourceId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ resourceId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("resources")
      .delete()
      .eq("id", data.resourceId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });