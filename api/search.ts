/**
 * Vercel Serverless: POST /api/search
 * Pipeline: (optional) OpenAI refine intent → Databricks SQL → OpenAI audit → SearchResult.
 */
import { DBSQLClient } from "@databricks/sql";
import OpenAI from "openai";
import {
  COL_NAME,
  COL_LAT,
  COL_LNG,
  COL_STATE,
  COL_DISTRICT,
  COL_DESCRIPTION,
  COL_PROCEDURE,
  COL_DOCTORS,
  COL_STAFF,
  SQL_LIMIT,
  MAX_QUERY_LEN,
} from "./_lib/constants";
import {
  buildSearchSqlFromRefinement,
  buildSearchSqlFromTokens,
  tokenizeQuery,
  type SearchSqlContext,
} from "./_lib/buildSql";
import { refineSearchIntent } from "./_lib/refineIntent";
import { slog } from "./_lib/log";

export const maxDuration = 60;

const OPENAI_MODEL = "gpt-5-nano-2025-08-07";

/** Vercel Pro allows 60s; Hobby caps lower — tune if functions are killed. */
const TIME = {
  refineMs: 12_000,
  sqlMs: 18_000,
  auditMs: 28_000,
} as const;

const RED_ZONE_RADIUS_KM = 20;
const RED_ZONE_NAME = "High-Risk Medical Desert";
const RED_ZONE_REASON_FALLBACK =
  "Several nearby listings show low verification validation scores.";
const EVIDENCE_SOURCE = "Official Medical Record";
const ORPHAN_INCONSISTENCY =
  "Model verification incomplete due to timeout";
const QUOTE_VERIFY_FAIL = "Evidence quote could not be verified against source text";

/** Set API_USE_REFINE=0 to skip OpenAI intent step (token-only SQL). */
const USE_REFINE = process.env.API_USE_REFINE !== "0";

interface EvidenceItem {
  source: string;
  quote: string;
  highlight?: string;
}

interface Facility {
  id: number;
  name: string;
  lat: number;
  lng: number;
  state: string;
  district: string;
  score: number;
  capabilities: string[];
  doctors: number;
  beds: number;
  evidence: EvidenceItem[];
  inconsistencies: string[];
  lastVerified: string;
}

interface RedZone {
  id: number;
  name: string;
  center: [number, number];
  radiusKm: number;
  reason: string;
}

interface SearchResult {
  query: string;
  facilities: Facility[];
  redZones: RedZone[];
  totalMatched: number;
}

interface SqlFacilityRow {
  index: number;
  raw: Record<string, unknown>;
  name: string;
  state: string;
  district: string;
  description: string;
  procedure: string;
  doctors: number;
  staff: boolean;
  lat: number;
  lng: number;
  idValue: unknown;
}

interface LlmItem {
  index: number;
  trust_score?: number;
  capabilities?: string[];
  evidence?: Array<{ quote?: string; highlight?: string }>;
  inconsistencies?: string[];
}

interface LlmResponseShape {
  items?: LlmItem[];
  redZoneReason?: string;
}

type ApiRequest = {
  method?: string;
  body?: unknown;
  headers?: { [k: string]: string | string[] | undefined };
};

type ApiResponse = {
  status: (code: number) => ApiResponse;
  setHeader: (k: string, v: string) => void;
  json: (b: unknown) => void;
  end: (body?: string) => void;
};

export default async function handler(
  req: ApiRequest,
  res: ApiResponse,
): Promise<void> {
  const tRequest = Date.now();
  setCors(res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  let body: unknown;
  try {
    body =
      typeof req.body === "string" ? JSON.parse(req.body as string) : req.body;
  } catch {
    res.status(400).json({ error: "Invalid JSON payload" });
    return;
  }

  const qRaw =
    body &&
    typeof body === "object" &&
    "query" in body &&
    typeof (body as { query: unknown }).query === "string"
      ? (body as { query: string }).query
      : null;

  if (qRaw === null) {
    res.status(400).json({ error: "Missing query in JSON body" });
    return;
  }

  const query = qRaw.trim().substring(0, MAX_QUERY_LEN);
  if (!query.length) {
    res.status(400).json({ error: "Missing query in JSON body" });
    return;
  }

  const userLat = parseOptionalCoord(body, "userLat");
  const userLng = parseOptionalCoord(body, "userLng");
  const sqlCtx: SearchSqlContext = { userLat, userLng };

  const host = process.env.DATABRICKS_HOST;
  const path = process.env.DATABRICKS_PATH;
  const token = process.env.DATABRICKS_TOKEN;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!host || !path || !token || !openaiKey) {
    res
      .status(500)
      .json({ error: "Server Configuration Error: Missing API Keys" });
    return;
  }

  slog("1_request", {
    queryLen: query.length,
    queryPreview: query.slice(0, 120),
    hasUserGeo: userLat != null && userLng != null,
  });

  const openai = new OpenAI({ apiKey: openaiKey });
  let sql: string;
  let refineSource: "openai" | "token_fallback" = "token_fallback";

  const tRefine0 = Date.now();
  if (USE_REFINE) {
    const refined = await refineSearchIntent(
      openai,
      query,
      TIME.refineMs,
    );
    if (refined) {
      sql = buildSearchSqlFromRefinement(refined, sqlCtx);
      refineSource = "openai";
      slog("2_refine_ok", {
        ms: Date.now() - tRefine0,
        keywords: refined.keywords,
        stateHint: refined.stateHint,
        procedureHints: refined.procedureHints,
        ruralIntent: refined.ruralIntent,
        cityHint: refined.cityHint,
        intents: {
          icu: refined.icuIntent,
          em247: refined.emergency247Intent,
          affordable: refined.affordableIntent,
          small: refined.smallFacilityIntent,
        },
      });
    } else {
      const tokens = tokenizeQuery(query);
      sql = buildSearchSqlFromTokens(tokens, sqlCtx);
      slog("2_refine_miss_use_tokens", {
        ms: Date.now() - tRefine0,
        tokenCount: tokens.length,
        tokens,
      });
    }
  } else {
    const tokens = tokenizeQuery(query);
    sql = buildSearchSqlFromTokens(tokens, sqlCtx);
    slog("2_refine_skipped", { tokenCount: tokens.length, tokens });
  }

  slog("2b_sql", { refineSource, sql });

  const tSql0 = Date.now();
  let sqlRows: SqlFacilityRow[] = [];
  try {
    sqlRows = await runDatabricksQuery(host, path, token, sql, TIME.sqlMs);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Databricks query failed";
    slog("2c_databricks_error", { ms: Date.now() - tSql0, message: msg });
    res.status(502).json({ error: msg });
    return;
  }

  slog("3_sql_done", {
    ms: Date.now() - tSql0,
    mappedFacilityRows: sqlRows.length,
    sampleNames: sqlRows.slice(0, 3).map((r) => r.name),
  });

  if (sqlRows.length === 0) {
    slog("4_empty_short_circuit", {
      reason: "No SQL rows or all rows failed name/lat/lng validation.",
    });
    res.status(200).json({
      query,
      facilities: [],
      redZones: [],
      totalMatched: 0,
    });
    return;
  }

  const lastVerified = new Date().toISOString().split("T")[0]!;

  const tAudit0 = Date.now();
  let llm: LlmResponseShape | null = null;
  let openAiError: string | undefined;
  try {
    llm = await runOpenAiAudit(openai, query, sqlRows, TIME.auditMs);
  } catch (err) {
    openAiError = err instanceof Error ? err.message : String(err);
    slog("5_openai_audit_throw", { ms: Date.now() - tAudit0, message: openAiError });
    llm = null;
  }

  if (!llm || !Array.isArray(llm.items)) {
    slog("5b_openai_invalid", {
      ms: Date.now() - tAudit0,
      hasLlm: !!llm,
      itemsIsArray: Array.isArray(llm?.items),
      openAiError,
    });
    res.status(200).json({
      query,
      facilities: [],
      redZones: [],
      totalMatched: 0,
    });
    return;
  }

  slog("5c_openai_audit_ok", {
    ms: Date.now() - tAudit0,
    itemCount: llm.items.length,
  });

  const itemByIndex = new Map<number, LlmItem>();
  for (const it of llm.items) {
    if (
      it &&
      typeof it.index === "number" &&
      Number.isInteger(it.index) &&
      it.index >= 0
    ) {
      itemByIndex.set(it.index, it);
    }
  }

  const facilities: Facility[] = sqlRows.map((row, i) => {
    const analysis = itemByIndex.get(i);
    const hasModelRow = analysis !== undefined;
    const score = clampScore(
      hasModelRow && analysis!.trust_score !== undefined
        ? Number(analysis!.trust_score)
        : 50,
    );
    let capabilities =
      hasModelRow &&
      Array.isArray(analysis!.capabilities) &&
      analysis!.capabilities!.length
        ? analysis!.capabilities!.map(String)
        : ["General Care"];
    if (!capabilities.length) capabilities = ["General Care"];

    const haystack = `${row.description}\n${row.procedure}`;
    const evidence: EvidenceItem[] = [];
    const extraInconsistencies: string[] = [];

    if (hasModelRow && Array.isArray(analysis!.evidence)) {
      for (const ev of analysis!.evidence!) {
        if (ev && typeof ev.quote === "string" && ev.quote.length > 0) {
          if (isVerbatimQuote(ev.quote, haystack)) {
            evidence.push({
              source: EVIDENCE_SOURCE,
              quote: ev.quote,
              ...(typeof ev.highlight === "string"
                ? { highlight: ev.highlight }
                : {}),
            });
          } else {
            extraInconsistencies.push(QUOTE_VERIFY_FAIL);
          }
        }
      }
    }

    const inconsistencies = !hasModelRow
      ? [ORPHAN_INCONSISTENCY]
      : dedupeStrings([
          ...(Array.isArray(analysis!.inconsistencies) &&
          analysis!.inconsistencies!.length
            ? analysis!.inconsistencies!.map(String)
            : []),
          ...extraInconsistencies,
        ]);

    const idNum = numericIdFromRow(row.idValue, i + 1);

    return {
      id: idNum,
      name: row.name,
      lat: row.lat,
      lng: row.lng,
      state: row.state,
      district: row.district,
      score,
      capabilities,
      doctors: row.doctors,
      beds: 0,
      evidence,
      inconsistencies,
      lastVerified,
    };
  });

  facilities.sort((a, b) => b.score - a.score);

  const redZones = buildRedZones(facilities, llm.redZoneReason);

  const result: SearchResult = {
    query,
    facilities,
    redZones,
    totalMatched: facilities.length,
  };

  slog("6_response", {
    totalMs: Date.now() - tRequest,
    facilityCount: facilities.length,
    redZoneCount: redZones.length,
    topScores: facilities
      .slice(0, 5)
      .map((f) => ({ name: f.name, score: f.score })),
  });

  res.status(200).json(result);
}

function parseOptionalCoord(body: unknown, key: string): number | null {
  if (!body || typeof body !== "object") return null;
  const v = (body as Record<string, unknown>)[key];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim().length > 0) {
    const n = Number(v.trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function setCors(res: ApiResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function dedupeStrings(arr: string[]): string[] {
  return [...new Set(arr.filter(Boolean))];
}

function isVerbatimQuote(quote: string, haystack: string): boolean {
  const q = quote.trim();
  if (!q.length) return false;
  return haystack.toLowerCase().includes(q.toLowerCase());
}

function pick(
  row: Record<string, unknown>,
  candidates: string[],
): unknown {
  for (const c of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, c)) return row[c];
    const want = c.toLowerCase();
    for (const k of Object.keys(row)) {
      if (k.toLowerCase() === want) return row[k];
    }
  }
  return undefined;
}

function mapRowToSqlFacility(
  raw: Record<string, unknown>,
  index: number,
): SqlFacilityRow | null {
  const name = String(pick(raw, [COL_NAME, "name"]) ?? "").trim();
  const lat = Number(pick(raw, [COL_LAT, "latitude"]));
  const lng = Number(pick(raw, [COL_LNG, "longitude"]));
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  return {
    index,
    raw,
    name,
    state: String(pick(raw, [COL_STATE, "address_stateorregion"]) ?? ""),
    district: String(pick(raw, [COL_DISTRICT, "address_city"]) ?? ""),
    description: String(pick(raw, [COL_DESCRIPTION, "description"]) ?? ""),
    procedure: String(pick(raw, [COL_PROCEDURE, "procedure"]) ?? ""),
    doctors: Math.max(
      0,
      Math.floor(
        Number(pick(raw, ["doctors_norm", COL_DOCTORS, "numberdoctors"])) ||
          0,
      ),
    ),
    staff: parseStaffFlag(pick(raw, [COL_STAFF, "affiliated_staff_presence"])),
    lat,
    lng,
    idValue: pick(raw, ["id"]),
  };
}

function parseStaffFlag(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  const s = String(v ?? "").trim().toLowerCase();
  return s === "true" || s === "1" || s === "yes";
}

async function runDatabricksQuery(
  host: string,
  httpPath: string,
  token: string,
  sql: string,
  sqlTimeoutMs: number,
): Promise<SqlFacilityRow[]> {
  const client = new DBSQLClient();
  let session: Awaited<ReturnType<DBSQLClient["openSession"]>> | null = null;

  try {
    await client.connect({
      host,
      path: httpPath,
      token,
      authType: "access-token",
    });

    session = await client.openSession();

    const execPromise = (async () => {
      const op = await session!.executeStatement(sql, {
        maxRows: SQL_LIMIT,
      });
      try {
        return (await op.fetchAll()) as Record<string, unknown>[];
      } finally {
        await op.close();
      }
    })();

    const rows = await Promise.race([
      execPromise,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("SQL timeout")), sqlTimeoutMs),
      ),
    ]);

    const rawCount = rows.length;
    const out: SqlFacilityRow[] = [];
    let dropped = 0;
    let i = 0;
    for (const raw of rows) {
      const mapped = mapRowToSqlFacility(raw, i);
      if (mapped) {
        mapped.index = out.length;
        out.push(mapped);
      } else {
        dropped++;
      }
      i++;
    }

    if (dropped > 0 && rawCount > 0) {
      const sample = rows[0] as Record<string, unknown>;
      slog("3a_map_drop_sample", {
        rawCount,
        dropped,
        kept: out.length,
        sampleKeys: sample ? Object.keys(sample).slice(0, 25) : [],
      });
    }

    slog("3b_sql_rows", { rawCount, mappedCount: out.length, dropped });
    return out;
  } finally {
    try {
      await session?.close();
    } catch {
      /* ignore */
    }
    try {
      await client.close();
    } catch {
      /* ignore */
    }
  }
}

async function runOpenAiAudit(
  openai: OpenAI,
  userQuery: string,
  rows: SqlFacilityRow[],
  auditTimeoutMs: number,
): Promise<LlmResponseShape> {
  const payload = rows.map((r) => ({
    index: r.index,
    name: r.name,
    state: r.state,
    district: r.district,
    description: r.description,
    procedure: r.procedure,
    doctors: r.doctors,
    staff: r.staff,
    lat: r.lat,
    lng: r.lng,
  }));

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), auditTimeoutMs);

  try {
    const completion = await openai.chat.completions.create(
      {
        model: OPENAI_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You are a medical data auditor. You receive facility rows from an official database (JSON array in the user message). Each row has an "index" field (0-based) that you MUST echo back in your output.

Return a single JSON object with exactly two keys:
1) "items" — array of objects, one per distinct index you analyzed. Each object MUST have:
   - "index" (integer, matching the input row)
   - "trust_score" (number 0-100)
   - "capabilities" (string array, inferred from description+procedure only)
   - "evidence" (array of { "quote": string, "highlight"?: string }) where each "quote" MUST be a verbatim substring copied from that row's "description" or "procedure" fields only (no invention). If none, use empty array.
   - "inconsistencies" (string array): contradictions e.g. many surgical claims but doctors is 0, or staff false but text implies full surgical team. Empty array if none.

2) "redZoneReason" — one short English sentence explaining regional risk if many facilities look untrustworthy; can be empty string.

Rules: Lower trust_score when text contradicts structured fields (e.g. doctors is 0 but text claims 24/7 major surgery). Never copy coordinates into evidence.`,
          },
          {
            role: "user",
            content: `User search query (context only): ${JSON.stringify(userQuery)}

Facility rows (JSON):
${JSON.stringify(payload)}`,
          },
        ],
        max_completion_tokens: 2048,
      },
      { signal: controller.signal },
    );

    const text = completion.choices[0]?.message?.content;
    if (!text) {
      slog("5_openai_audit_no_content", {
        finishReason: completion.choices[0]?.finish_reason,
      });
      return { items: [], redZoneReason: "" };
    }
    try {
      return JSON.parse(text) as LlmResponseShape;
    } catch (parseErr) {
      slog("5_openai_audit_json_error", {
        message: parseErr instanceof Error ? parseErr.message : String(parseErr),
        textPreview: text.slice(0, 400),
      });
      return { items: [], redZoneReason: "" };
    }
  } finally {
    clearTimeout(t);
  }
}

function clampScore(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function numericIdFromRow(idVal: unknown, fallback: number): number {
  if (idVal === null || idVal === undefined) return fallback;
  const n = Number(idVal);
  if (Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER)
    return Math.floor(n);
  return fallback;
}

function buildRedZones(
  facilities: Facility[],
  redZoneReason: string | undefined,
): RedZone[] {
  const low = facilities.filter((f) => f.score < 50);
  if (low.length === 0) return [];

  const coords = low.filter(
    (f) => Number.isFinite(f.lat) && Number.isFinite(f.lng),
  );
  if (coords.length === 0) return [];

  const avgLat =
    coords.reduce((s, f) => s + f.lat, 0) / coords.length;
  const avgLng =
    coords.reduce((s, f) => s + f.lng, 0) / coords.length;

  const reason =
    typeof redZoneReason === "string" && redZoneReason.trim().length > 0
      ? redZoneReason.trim()
      : RED_ZONE_REASON_FALLBACK;

  return [
    {
      id: 1,
      name: RED_ZONE_NAME,
      center: [avgLat, avgLng] as [number, number],
      radiusKm: RED_ZONE_RADIUS_KM,
      reason,
    },
  ];
}
