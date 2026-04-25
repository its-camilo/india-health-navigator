import OpenAI from "openai";
import { MAX_QUERY_LEN } from "./constants";
import { slog } from "./log";
import type { Refinement } from "./buildSql";

const OPENAI_MODEL = "gpt-5-nano-2025-08-07";

function normalizeRefinement(raw: unknown): Refinement | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  const kwRaw = o.keywords;
  const keywords = Array.isArray(kwRaw)
    ? kwRaw
        .map((x) => String(x ?? "").trim())
        .filter((s) => s.length >= 2)
        .slice(0, 6)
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
        model: OPENAI_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You extract search intent for a hospital/facility database in India. Output a single JSON object with exactly these keys:
- "keywords": string array, max 6. Short tokens useful for search: geography, facility type, or medical topic. Do NOT invent places not implied by the user. No conversational words.
- "stateHint": string or null — Indian state or UT if clearly implied (e.g. "Bihar"); else null.
- "procedureHints": string array, max 3 — procedure or service terms clearly implied (e.g. appendectomy, knee replacement). Prefer specific terms; avoid overly broad tokens like bare "surgery".
- "cityHint": string or null — a single city name only if explicitly mentioned.
- "ruralIntent": boolean or null — true only if the user clearly wants rural areas, villages, outside major cities, or non-metro; else null or false.
- "smallFacilityIntent": boolean or null — true if user wants small/local clinics, low bed count, or "affordable" style small providers; else null or false.
- "icuIntent": boolean or null — true if ICU / intensive care is clearly requested.
- "emergency247Intent": boolean or null — true if 24/7 emergency or round-the-clock emergency is clearly requested.
- "affordableIntent": boolean or null — true if user mentions affordable, cheap, low cost, government hospital; else null or false.

Do not include conversational words in keywords. Do not output SQL.`,
          },
          {
            role: "user",
            content: q,
          },
        ],
        max_completion_tokens: 700,
      },
      { signal: controller.signal },
    );

    const text = completion.choices[0]?.message?.content;
    if (!text) {
      slog("2_refine_no_content", {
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
      aborted,
      message: e instanceof Error ? e.message : String(e),
    });
    return null;
  } finally {
    clearTimeout(t);
  }
}
