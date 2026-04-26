import OpenAI from "openai";
import type { Refinement } from "./buildSql.js";
import type { RedZone } from "./dynamicDesertZones.js";
import { slog } from "./log.js";

const NGO_MODEL =
  process.env.OPENAI_NGO_MODEL?.trim() || "gpt-4.1-mini-2025-04-14";

export interface NgoBriefingParams {
  query: string;
  refinement: Refinement | null;
  /** Compact facility rows (already search results). */
  facilities: Array<{
    name: string;
    state: string;
    district: string;
    score: number;
    inconsistencies: string[];
  }>;
  redZones: RedZone[];
  auditRedZoneReason?: string;
}

function criticalSummaries(
  facilities: NgoBriefingParams["facilities"],
  threshold: number,
  max: number,
) {
  return [...facilities]
    .filter((f) => f.score < threshold)
    .sort((a, b) => a.score - b.score)
    .slice(0, max)
    .map((f) => ({
      name: f.name,
      state: f.state,
      district: f.district,
      score: f.score,
      inconsistencies: f.inconsistencies.slice(0, 4),
    }));
}

function envNum(key: string, def: number): number {
  const raw = process.env[key]?.trim();
  if (!raw) return def;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : def;
}

/**
 * Second LLM pass: NGO-oriented field recommendations from query + risk zones.
 * Never throws; returns [] on failure.
 */
export async function runOpenAiNgoBriefing(
  openai: OpenAI,
  params: NgoBriefingParams,
  timeoutMs: number,
): Promise<string[]> {
  const criticalThreshold = envNum("API_CRITICAL_SCORE_THRESHOLD", 30);
  const summaries = criticalSummaries(params.facilities, criticalThreshold, 18);
  const zoneBrief = params.redZones.map((z) => ({
    kind: z.kind,
    name: z.name,
    reason: z.reason.slice(0, 220),
  }));

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const completion = await openai.chat.completions.create(
      {
        model: NGO_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You advise NGOs working on rural and underserved healthcare in India.
Reply with ONE JSON object only: { "recommendations": string[] }
- 5 to 8 short actionable bullets (English).
- Focus on verification, partnerships with district health authorities, mobile clinics, workforce, transparency, and safe referral — not diagnosis.
- Ground advice in the provided search query, optional refine hints, critical facilities list, and red zone summaries: "critical" = low-trust listing pin; "gap" = no rows matched that geography in this dataset; "interstitial" = possible corridor between clusters of returned facilities (relative to this search only, not verified population void).`,
          },
          {
            role: "user",
            content: JSON.stringify({
              userQuery: params.query.slice(0, 500),
              refinement: params.refinement
                ? {
                    stateHint: params.refinement.stateHint,
                    cityHint: params.refinement.cityHint,
                    ruralIntent: params.refinement.ruralIntent,
                    procedureHints: params.refinement.procedureHints?.slice(0, 5),
                  }
                : null,
              auditRedZoneReason: params.auditRedZoneReason?.slice(0, 400) ?? "",
              criticalFacilities: summaries,
              redZones: zoneBrief,
            }),
          },
        ],
        max_completion_tokens: 1000,
      },
      { signal: controller.signal },
    );

    const text = completion.choices[0]?.message?.content;
    if (!text) {
      slog("7_ngo_briefing_no_content", {
        model: NGO_MODEL,
        finishReason: completion.choices[0]?.finish_reason,
      });
      return [];
    }
    const parsed = JSON.parse(text) as { recommendations?: unknown };
    const rec = parsed.recommendations;
    if (!Array.isArray(rec)) return [];
    return rec
      .map((x) => String(x ?? "").trim())
      .filter((s) => s.length > 2)
      .slice(0, 10);
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    slog("7_ngo_briefing_error", {
      model: NGO_MODEL,
      aborted,
      message: e instanceof Error ? e.message : String(e),
    });
    return [];
  } finally {
    clearTimeout(t);
  }
}
