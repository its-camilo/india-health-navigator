/**
 * Vercel Serverless: POST /api/search
 * Pipeline: refine → SQL → audit → dynamic red zones → NGO briefing → SearchResult.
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
  COL_CAPACITY,
  SQL_LIMIT,
  MAX_QUERY_LEN,
} from "./_lib/constants.js";
import { serializeRowForJson } from "./_lib/serializeRow.js";
import {
  buildSearchSqlFromRefinement,
  buildSearchSqlFromTokens,
  tokenizeQuery,
  type Refinement,
  type SearchSqlContext,
} from "./_lib/buildSql.js";
import {
  buildDynamicDesertZones,
  type RedZone,
  type SearchGeoContext,
} from "./_lib/dynamicDesertZones.js";
import { runOpenAiNgoBriefing } from "./_lib/ngoBriefing.js";
import { refineSearchIntent } from "./_lib/refineIntent.js";
import { slog } from "./_lib/log.js";

/** Must match `vercel.json` → `functions["api/search.ts"].maxDuration` (seconds). */
export const maxDuration = 120;

const AUDIT_MODEL =
  process.env.OPENAI_AUDIT_MODEL?.trim() || "gpt-4.1-2025-04-14";

/**
 * Per-phase wall clocks (ms). Pipeline runs refine → SQL → audit in series; keep
 * `refineMs + sqlMs + auditMs` well under `maxDuration` (seconds) so Vercel does not 504 first.
 */
const TIME = {
  refineMs: 18_000,
  sqlMs: 55_000,
  auditMs: 35_000,
  /** NGO briefing LLM; keep sum(refineMs+sqlMs+auditMs+ngoMs) under maxDuration (s). */
  ngoMs: 20_000,
} as const;

const EVIDENCE_SOURCE = "Official Medical Record";
const ORPHAN_TIMEOUT =
  "Model verification incomplete due to timeout or cancellation.";
const ORPHAN_TRUNCATED =
  "Model verification incomplete: response was truncated (output token limit).";
const ORPHAN_PARSE =
  "Model verification incomplete: audit response could not be parsed.";
const ORPHAN_ERROR =
  "Model verification failed (request or API error).";
const ORPHAN_EMPTY =
  "Model verification incomplete: model returned no usable output.";
const ORPHAN_INCOMPLETE =
  "Model verification incomplete: audit response missing this row.";
const NOT_AUDITED_SAMPLE =
  "Trust score not computed by LLM audit (row beyond sample limit).";
const QUOTE_VERIFY_FAIL = "Evidence quote could not be verified against source text";

/** Set API_USE_REFINE=0 to skip OpenAI intent step (token-only SQL). */
const USE_REFINE = process.env.API_USE_REFINE !== "0";

const EXCEL_ROW_COLUMN = process.env.API_EXCEL_ROW_COLUMN?.trim() || "";
const AUDIT_TEXT_FIELD_MAX = 800;

/** Rows sent to OpenAI audit (first N); rest of SQL rows still returned with sourceRow. */
function resolveAuditRowLimit(rowCount: number): number {
  const raw = process.env.API_AUDIT_ROW_LIMIT;
  let n = raw ? Number.parseInt(String(raw).trim(), 10) : 6;
  if (!Number.isFinite(n) || n < 1) n = 6;
  n = Math.min(10, n);
  return Math.min(rowCount, n);
}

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
  /** Serialized Delta row (all columns from SELECT *). */
  sourceRow: Record<string, unknown>;
  /** Excel/source row index when API_EXCEL_ROW_COLUMN is set and present. */
  excelRow: string | number | null;
  /** Short explanation of trust_score from the audit model (empty if audit skipped). */
  trustSummary: string;
}

interface SearchResult {
  query: string;
  facilities: Facility[];
  redZones: RedZone[];
  ngoRecommendations: string[];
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
  beds: number;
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
  /** Model explanation for trust_score (1–3 sentences). */
  score_rationale?: string;
}

interface LlmResponseShape {
  items?: LlmItem[];
  redZoneReason?: string;
}

type AuditMetaKind =
  | "ok"
  | "length"
  | "empty_output"
  | "parse"
  | "abort"
  | "error";

interface AuditMeta {
  kind: AuditMetaKind;
  finishReason: string | null;
}

function emptyLlm(): LlmResponseShape {
  return { items: [], redZoneReason: "" };
}

function orphanMessageForAuditMeta(meta: AuditMeta): string {
  switch (meta.kind) {
    case "length":
      return ORPHAN_TRUNCATED;
    case "empty_output":
      return ORPHAN_EMPTY;
    case "parse":
      return ORPHAN_PARSE;
    case "abort":
      return ORPHAN_TIMEOUT;
    case "error":
      return ORPHAN_ERROR;
    case "ok":
      return ORPHAN_INCOMPLETE;
    default:
      return ORPHAN_ERROR;
  }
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
  let refinement: Refinement | null = null;
  let refineSource: SearchGeoContext["refineSource"] = "token_fallback";

  const tRefine0 = Date.now();
  if (!USE_REFINE) {
    refineSource = "skipped";
    const tokens = tokenizeQuery(query);
    sql = buildSearchSqlFromTokens(tokens, sqlCtx);
    slog("2_refine_skipped", { tokenCount: tokens.length, tokens });
  } else {
    const refined = await refineSearchIntent(
      openai,
      query,
      TIME.refineMs,
    );
    if (refined) {
      refinement = refined;
      refineSource = "openai";
      sql = buildSearchSqlFromRefinement(refined, sqlCtx);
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
      refineSource = "token_fallback";
      const tokens = tokenizeQuery(query);
      sql = buildSearchSqlFromTokens(tokens, sqlCtx);
      slog("2_refine_miss_use_tokens", {
        ms: Date.now() - tRefine0,
        tokenCount: tokens.length,
        tokens,
      });
    }
  }

  const geoContext: SearchGeoContext = {
    refinement,
    refineSource,
    userLat,
    userLng,
    queryPreview: query.slice(0, 120),
  };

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
    const redZones = buildDynamicDesertZones([], undefined, geoContext);
    const ngoRecommendations = await runOpenAiNgoBriefing(
      openai,
      {
        query,
        refinement: geoContext.refinement,
        facilities: [],
        redZones,
        auditRedZoneReason: undefined,
      },
      TIME.ngoMs,
    );
    res.status(200).json({
      query,
      facilities: [],
      redZones,
      ngoRecommendations,
      totalMatched: 0,
    });
    return;
  }

  const lastVerified = new Date().toISOString().split("T")[0]!;

  const auditRowLimit = resolveAuditRowLimit(sqlRows.length);
  const rowsForAudit = sqlRows.slice(0, auditRowLimit);

  const tAudit0 = Date.now();
  const auditOut = await runOpenAiAudit(
    openai,
    query,
    rowsForAudit,
    TIME.auditMs,
  );
  let llm = auditOut.llm;
  let auditMeta = auditOut.meta;

  if (!llm || !Array.isArray(llm.items)) {
    slog("5b_openai_degraded", {
      ms: Date.now() - tAudit0,
      hasLlm: !!llm,
      itemsIsArray: Array.isArray(llm?.items),
      auditKind: auditMeta.kind,
    });
    llm = { items: [], redZoneReason: "" };
    if (auditMeta.kind === "ok") {
      auditMeta = { kind: "parse", finishReason: auditMeta.finishReason };
    }
  }

  slog("5c_openai_audit_ok", {
    ms: Date.now() - tAudit0,
    auditModel: AUDIT_MODEL,
    auditKind: auditMeta.kind,
    finishReason: auditMeta.finishReason,
    itemCount: llm.items.length,
    auditRowLimit,
    sqlRowCount: sqlRows.length,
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
        ? analysis!.capabilities!.map(String).slice(0, 3)
        : ["General Care"];
    if (!capabilities.length) capabilities = ["General Care"];

    const haystack = `${row.description}\n${row.procedure}`;
    const evidence: EvidenceItem[] = [];
    const extraInconsistencies: string[] = [];

    if (hasModelRow && Array.isArray(analysis!.evidence)) {
      for (const ev of analysis!.evidence!) {
        if (evidence.length >= 1) break;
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

    const inconsistencies = hasModelRow
      ? dedupeStrings([
          ...(Array.isArray(analysis!.inconsistencies) &&
          analysis!.inconsistencies!.length
            ? analysis!.inconsistencies!.map(String)
            : []),
          ...extraInconsistencies,
        ])
      : i >= auditRowLimit
        ? [NOT_AUDITED_SAMPLE]
        : [orphanMessageForAuditMeta(auditMeta)];

    const idNum = numericIdFromRow(row.idValue, i + 1);

    const trustSummary = (() => {
      if (!hasModelRow || !analysis) return "";
      const r =
        typeof analysis.score_rationale === "string"
          ? analysis.score_rationale
          : typeof (analysis as { scoreRationale?: string }).scoreRationale ===
              "string"
            ? (analysis as { scoreRationale: string }).scoreRationale
            : "";
      return r.trim().slice(0, 400);
    })();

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
      beds: row.beds,
      evidence,
      inconsistencies,
      lastVerified,
      sourceRow: serializeRowForJson(row.raw),
      excelRow: pickExcelRow(row.raw),
      trustSummary,
    };
  });

  facilities.sort((a, b) => b.score - a.score);

  const redZones = buildDynamicDesertZones(
    facilities,
    llm.redZoneReason,
    geoContext,
  );

  const ngoRecommendations = await runOpenAiNgoBriefing(
    openai,
    {
      query,
      refinement: geoContext.refinement,
      facilities: facilities.map((f) => ({
        name: f.name,
        state: f.state,
        district: f.district,
        score: f.score,
        inconsistencies: f.inconsistencies,
      })),
      redZones,
      auditRedZoneReason: llm.redZoneReason,
    },
    TIME.ngoMs,
  );

  const result: SearchResult = {
    query,
    facilities,
    redZones,
    ngoRecommendations,
    totalMatched: facilities.length,
  };

  slog("6_response", {
    totalMs: Date.now() - tRequest,
    facilityCount: facilities.length,
    redZoneCount: redZones.length,
    ngoCount: ngoRecommendations.length,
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

function bedsFromCapacityRaw(raw: Record<string, unknown>): number {
  const v = pick(raw, [COL_CAPACITY, "capacity"]);
  if (v == null) return 0;
  if (typeof v === "number" && Number.isFinite(v))
    return Math.max(0, Math.floor(v));
  const s = String(v).trim().toLowerCase();
  if (!s || s === "null" || s === "n/a" || s === "na") return 0;
  const n = Number(s);
  if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  return 0;
}

function pickExcelRow(raw: Record<string, unknown>): string | number | null {
  if (!EXCEL_ROW_COLUMN) return null;
  const v = pick(raw, [EXCEL_ROW_COLUMN]);
  if (v == null) return null;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const t = v.trim();
    if (!t || t.toLowerCase() === "null") return null;
    const n = Number(t);
    if (Number.isFinite(n) && String(n) === t) return n;
    return t.slice(0, 80);
  }
  if (typeof v === "bigint") return v.toString();
  return String(v).slice(0, 80);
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
    beds: bedsFromCapacityRaw(raw),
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

function truncAuditText(s: string, max = AUDIT_TEXT_FIELD_MAX): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max)}…`;
}

async function runOpenAiAudit(
  openai: OpenAI,
  userQuery: string,
  rows: SqlFacilityRow[],
  auditTimeoutMs: number,
): Promise<{ llm: LlmResponseShape; meta: AuditMeta }> {
  const payload = rows.map((r) => ({
    index: r.index,
    name: r.name,
    state: r.state,
    district: r.district,
    description: truncAuditText(r.description),
    procedure: truncAuditText(r.procedure),
    doctors: r.doctors,
    staff: r.staff,
    lat: r.lat,
    lng: r.lng,
  }));

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), auditTimeoutMs);

  try {
    try {
      const completion = await openai.chat.completions.create(
        {
          model: AUDIT_MODEL,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `Medical data auditor. Input: JSON array of facility rows; each row has "index" (0-based). Output ONE JSON object only.

Keys:
1) "items": array with EXACTLY one object per input row, same order/length as input. Each object fields:
   - "index" (int, must match input row index)
   - "trust_score" (0-100)
   - "score_rationale": ONE short sentence only (why this score)
   - "capabilities": max 3 short strings from description/procedure text only
   - "evidence": max ONE object { "quote", "highlight"? } — quote must be exact substring of that row's description or procedure in the payload; else []
   - "inconsistencies": max 2 short strings; [] if none

2) "redZoneReason": one short English sentence or ""

Rules: Penalize trust when text contradicts doctors/staff counts. No coordinates in quotes. Compact JSON, no markdown.`,
            },
            {
              role: "user",
              content: `User search query (context only): ${JSON.stringify(userQuery)}

Facility rows (JSON):
${JSON.stringify(payload)}`,
            },
          ],
          max_completion_tokens: 6144,
        },
        { signal: controller.signal },
      );

      const choice = completion.choices[0];
      const finishReason =
        typeof choice?.finish_reason === "string" ? choice.finish_reason : null;
      const text = choice?.message?.content;
      if (!text) {
        slog("5_openai_audit_no_content", {
          model: AUDIT_MODEL,
          finishReason,
        });
        const kind: AuditMetaKind =
          finishReason === "length" ? "length" : "empty_output";
        return { llm: emptyLlm(), meta: { kind, finishReason } };
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch (parseErr) {
        slog("5_openai_audit_json_error", {
          model: AUDIT_MODEL,
          message:
            parseErr instanceof Error ? parseErr.message : String(parseErr),
          textPreview: text.slice(0, 400),
        });
        return {
          llm: emptyLlm(),
          meta: { kind: "parse", finishReason },
        };
      }
      const llm = parsed as LlmResponseShape;
      if (!llm || typeof llm !== "object") {
        return {
          llm: emptyLlm(),
          meta: { kind: "parse", finishReason },
        };
      }
      if (!Array.isArray(llm.items)) {
        return {
          llm: { ...llm, items: [] },
          meta: { kind: "parse", finishReason },
        };
      }
      return {
        llm,
        meta: { kind: "ok", finishReason },
      };
    } catch (inner: unknown) {
      const aborted =
        inner instanceof Error &&
        (inner.name === "AbortError" || /aborted/i.test(inner.message));
      slog("5_openai_audit_throw", {
        model: AUDIT_MODEL,
        aborted,
        message: inner instanceof Error ? inner.message : String(inner),
      });
      return {
        llm: emptyLlm(),
        meta: { kind: aborted ? "abort" : "error", finishReason: null },
      };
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

