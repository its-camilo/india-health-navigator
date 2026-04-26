import OpenAI from "openai";
import { MAX_QUERY_LEN } from "./constants.js";
import { slog } from "./log.js";
import type { Refinement } from "./buildSql.js";

const REFINE_MODEL =
  process.env.OPENAI_REFINE_MODEL?.trim() || "gpt-4.1-mini-2025-04-14";

function normalizeRefinement(raw: unknown): Refinement | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const kwRaw = o.keywords;
  const keywords = Array.isArray(kwRaw)
    ? kwRaw
        .map((x) => String(x ?? "").trim())
        .filter((s) => s.length >= 2)
        .slice(0, 4)
    : [];

  const sh = o.stateHint;
  const stateHint =
    typeof sh === "string" && sh.trim().length > 0 ? sh.trim().slice(0, 40) : null;

  const ph = o.procedureHints;
  const procedureHints = Array.isArray(ph)
    ? ph
        .map((x) => String(x ?? "").trim())
        .filter((s) => s.length >= 2)
        .slice(0, 3)
    : [];

  const ruralIntent =
    o.ruralIntent === true ? true : o.ruralIntent === false ? false : null;
  const smallFacilityIntent =
    o.smallFacilityIntent === true
      ? true
      : o.smallFacilityIntent === false
        ? false
        : null;
  const icuIntent =
    o.icuIntent === true ? true : o.icuIntent === false ? false : null;
  const emergency247Intent =
    o.emergency247Intent === true
      ? true
      : o.emergency247Intent === false
        ? false
        : null;
  const affordableIntent =
    o.affordableIntent === true
      ? true
      : o.affordableIntent === false
        ? false
        : null;

  const ch = o.cityHint;
  const cityHint =
    typeof ch === "string" && ch.trim().length > 0 ? ch.trim().slice(0, 60) : null;

  return {
    keywords,
    stateHint,
    procedureHints,
    ruralIntent,
    smallFacilityIntent,
    cityHint,
    icuIntent,
    emergency247Intent,
    affordableIntent,
  };
}

function refinementHasSignal(r: Refinement): boolean {
  return (
    r.keywords.length > 0 ||
    !!r.stateHint ||
    r.procedureHints.length > 0 ||
    !!r.cityHint ||
    r.ruralIntent === true ||
    r.smallFacilityIntent === true ||
    r.icuIntent === true ||
    r.emergency247Intent === true ||
    r.affordableIntent === true
  );
}

/**
 * OpenAI step A: extract compact search intent. No SQL. Fails → return null (caller uses token fallback).
 */
export async function refineSearchIntent(
  openai: OpenAI,
  userQuery: string,
  timeoutMs: number,
): Promise<Refinement | null> {
  const q = userQuery.trim().substring(0, MAX_QUERY_LEN);
  if (!q) return null;

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const completion = await openai.chat.completions.create(
      {
        model: REFINE_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `Extract search intent for an India hospital/facility table. Reply with ONE compact JSON object only (no prose, no markdown).

Keys (use null where not applicable; use false only for explicit booleans when needed):
- "keywords": string[], max 4 — geography or facility-type tokens for text search ONLY. Do NOT repeat the state name here if "stateHint" is set. No filler words.
- "stateHint": string|null — Indian state/UT if clear.
- "procedureHints": string[], max 3 — specific procedures/services only (e.g. appendectomy). Not bare "surgery".
- "cityHint": string|null — only if a city is explicitly named.
- "ruralIntent": boolean|null — true only if user clearly wants rural/non-metro/outside major cities.
- "smallFacilityIntent": boolean|null — true for small clinic / low beds / affordable angle.
- "icuIntent": boolean|null — true if ICU requested.
- "emergency247Intent": boolean|null — true if 24/7 emergency requested.
- "affordableIntent": boolean|null — true if cost/affordable/government hospital implied.

No SQL. Keep JSON small to avoid truncation.`,
          },
          {
            role: "user",
            content: q,
          },
        ],
        max_completion_tokens: 1500,
      },
      { signal: controller.signal },
    );

    const text = completion.choices[0]?.message?.content;
    if (!text) {
      slog("2_refine_no_content", {
        model: REFINE_MODEL,
        finishReason: completion.choices[0]?.finish_reason,
      });
      return null;
    }
    const parsed = JSON.parse(text) as unknown;
    const r = normalizeRefinement(parsed);
    if (!r || !refinementHasSignal(r)) return null;
    return r;
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    slog("2_refine_error", {
      model: REFINE_MODEL,
      aborted,
      message: e instanceof Error ? e.message : String(e),
    });
    return null;
  } finally {
    clearTimeout(t);
  }
}
