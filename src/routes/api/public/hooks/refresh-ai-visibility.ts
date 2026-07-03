/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";

/**
 * Cron entry: refresh AI visibility probes for every business whose
 * next_refresh_at is in the past (or null). Auth via Supabase anon `apikey`
 * header per the standard pg_cron pattern.
 */
export const Route = createFileRoute("/api/public/hooks/refresh-ai-visibility")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apikey = request.headers.get("apikey");
        const expected = process.env.SUPABASE_PUBLISHABLE_KEY;
        if (!expected || apikey !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const nowIso = new Date().toISOString();

        // Find business ids needing a refresh
        const { data: due, error } = await supabaseAdmin
          .from("ai_visibility")
          .select("business_id,next_refresh_at,data_source")
          .or(`next_refresh_at.is.null,next_refresh_at.lte.${nowIso}`)
          .eq("data_source", "real_probe")
          .limit(5);
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

        const { runAIVisibilityProbe } = await import("@/lib/ai-visibility/runner.server");
        const results: Array<{ businessId: string; status: string; error?: string }> = [];
        for (const row of due ?? []) {
          try {
            // Get owning user via businesses table
            const { data: biz } = await supabaseAdmin
              .from("businesses").select("user_id").eq("id", row.business_id).maybeSingle();
            if (!biz?.user_id) continue;
            await runAIVisibilityProbe(supabaseAdmin, biz.user_id, row.business_id);
            results.push({ businessId: row.business_id, status: "ok" });
          } catch (e) {
            results.push({ businessId: row.business_id, status: "failed", error: e instanceof Error ? e.message : String(e) });
          }
        }

        return new Response(JSON.stringify({ processed: results.length, results }), {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});