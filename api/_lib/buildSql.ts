import {
  COL_CAPACITY,
  COL_DISTRICT,
  COL_LAT,
  COL_LNG,
  COL_NAME,
  COL_STATE,
  STOP_WORDS,
  escapeSqlString,
  INDIA_LAT_MAX,
  INDIA_LAT_MIN,
  INDIA_LNG_MAX,
  INDIA_LNG_MIN,
  MAX_TOKEN_FALLBACK,
  RURAL_CAPACITY_THRESHOLD,
  SMALL_FACILITY_CAPACITY_MAX,
  SQL_LIMIT,
  fromClauseAliased,
  selectStarWithDoctorsNormSql,
} from "./constants.js";
import { metroCitiesForState } from "./metroCitiesByState.js";
import {
  affordableProxy,
  emergency247OrDescription,
  icuCapabilityOrDescription,
  medicalTermsCombinedOr,
} from "./sqlPredicates.js";

export interface SearchSqlContext {
  userLat?: number | null;
  userLng?: number | null;
}

export interface Refinement {
  keywords: string[];
  stateHint: string | null;
  procedureHints: string[];
  ruralIntent: boolean | null;
  smallFacilityIntent: boolean | null;
  cityHint: string | null;
  icuIntent: boolean | null;
  emergency247Intent: boolean | null;
  affordableIntent: boolean | null;
}

export function tokenizeQuery(q: string): string[] {
  const parts = q
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9\u00c0-\u024f]/gi, ""))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return [...new Set(parts)].slice(0, MAX_TOKEN_FALLBACK);
}

function sanitizeToken(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f]/gi, "")
    .slice(0, 48);
}

function sanitizeCityHint(h: string): string {
  return h
    .trim()
    .replace(/[^a-z0-9\s\u00c0-\u024f-]/gi, "")
    .slice(0, 60);
}

function hasValidUserGeo(ctx?: SearchSqlContext): boolean {
  const lat = ctx?.userLat;
  const lng = ctx?.userLng;
  if (lat == null || lng == null) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return (
    lat >= INDIA_LAT_MIN &&
    lat <= INDIA_LAT_MAX &&
    lng >= INDIA_LNG_MIN &&
    lng <= INDIA_LNG_MAX
  );
}

function sortDistanceExpr(ulat: number, ulng: number): string {
  return `SQRT(POWER(TRY_CAST(${COL_LAT} AS DOUBLE) - (${ulat}), 2) + POWER(TRY_CAST(${COL_LNG} AS DOUBLE) - (${ulng}), 2))`;
}

function capacityLessThan(max: number): string {
  const c = COL_CAPACITY;
  return `(
    CAST(${c} AS STRING) IS NOT NULL
    AND TRIM(CAST(${c} AS STRING)) <> ''
    AND LOWER(TRIM(CAST(${c} AS STRING))) NOT IN ('null', 'n/a', 'na', 'none')
    AND TRY_CAST(TRIM(CAST(${c} AS STRING)) AS DOUBLE) IS NOT NULL
    AND TRY_CAST(TRIM(CAST(${c} AS STRING)) AS DOUBLE) < ${max}
  )`;
}

function stateClauseSql(stateHint: string): string {
  const hint = stateHint.trim();
  if (!hint) return "";
  const lit = escapeSqlString(hint.toLowerCase());
  const st = `LOWER(TRIM(CAST(${COL_STATE} AS STRING)))`;
  const ct = `LOWER(TRIM(CAST(${COL_DISTRICT} AS STRING)))`;
  return `(${st} LIKE '%${lit}%' OR ${ct} LIKE '%${lit}%')`;
}

function cityClauseSql(cityHint: string): string {
  const h = sanitizeCityHint(cityHint);
  if (!h.length) return "";
  const lit = escapeSqlString(h.toLowerCase().replace(/\s+/g, " ").trim());
  const ct = `LOWER(TRIM(CAST(${COL_DISTRICT} AS STRING)))`;
  return `(${ct} LIKE '%${lit}%')`;
}

/** Rural hybrid (A OR B): outside listed metros OR small capacity. */
function ruralHybridSql(stateHint: string | null): string {
  const capPart = capacityLessThan(RURAL_CAPACITY_THRESHOLD);
  const metros = metroCitiesForState(stateHint);
  const cityLower = `LOWER(TRIM(CAST(${COL_DISTRICT} AS STRING)))`;
  if (metros && metros.length > 0) {
    const inList = metros.map((m) => `'${escapeSqlString(m.toLowerCase())}'`).join(", ");
    return `((${cityLower} NOT IN (${inList})) OR (${capPart}))`;
  }
  return `(${capPart})`;
}

function refinementIntentClauses(r: Refinement): string[] {
  const parts: string[] = [];
  if (r.icuIntent === true) parts.push(icuCapabilityOrDescription());
  if (r.emergency247Intent === true) parts.push(emergency247OrDescription());
  if (r.affordableIntent === true) {
    parts.push(`(${affordableProxy()} OR ${capacityLessThan(50)})`);
  }
  if (r.smallFacilityIntent === true) {
    parts.push(capacityLessThan(SMALL_FACILITY_CAPACITY_MAX));
  }
  if (r.ruralIntent === true) {
    parts.push(ruralHybridSql(r.stateHint));
  }
  return parts;
}

const MEDICAL_OR_TERM_CAP = 4;

function uniqueRefinementTerms(r: Refinement): string[] {
  const stateLower = (r.stateHint ?? "").trim().toLowerCase();
  const terms: string[] = [];

  const pushTerm = (raw: string) => {
    const t = sanitizeToken(raw);
    if (t.length < 2) return;
    if (r.ruralIntent === true && t === "rural") return;
    if (stateLower.length > 0) {
      if (t === stateLower || stateLower.includes(t) || t.includes(stateLower))
        return;
    }
    if (!terms.includes(t)) terms.push(t);
  };

  for (const p of r.procedureHints) pushTerm(p);
  for (const k of r.keywords) pushTerm(k);

  return terms.slice(0, MEDICAL_OR_TERM_CAP);
}

function geoBoundsForSort(): string[] {
  return [
    `${COL_LAT} IS NOT NULL`,
    `${COL_LNG} IS NOT NULL`,
    `TRY_CAST(${COL_LAT} AS DOUBLE) BETWEEN ${INDIA_LAT_MIN} AND ${INDIA_LAT_MAX}`,
    `TRY_CAST(${COL_LNG} AS DOUBLE) BETWEEN ${INDIA_LNG_MIN} AND ${INDIA_LNG_MAX}`,
  ];
}

function assembleSelectOrderLimit(
  ctx: SearchSqlContext | undefined,
  whereParts: string[],
): string {
  const cols = selectStarWithDoctorsNormSql();
  const baseFrom = fromClauseAliased();
  const geo = hasValidUserGeo(ctx);
  const ulat = ctx?.userLat ?? 0;
  const ulng = ctx?.userLng ?? 0;

  const whereAll = [...whereParts];
  if (geo) whereAll.push(...geoBoundsForSort());

  const whereSql = whereAll.length ? `WHERE ${whereAll.join(" AND ")}` : "";

  if (geo) {
    const dist = sortDistanceExpr(ulat, ulng);
    return `SELECT ${cols}, ${dist} AS __sort_dist ${baseFrom} ${whereSql} ORDER BY __sort_dist ASC LIMIT ${SQL_LIMIT}`;
  }

  const orderBy = `ORDER BY COALESCE(${COL_NAME}, 'Unknown') ASC`;
  return `SELECT ${cols} ${baseFrom} ${whereSql} ${orderBy} LIMIT ${SQL_LIMIT}`;
}

/** Legacy path: OR across tokens on single haystack (kept for compatibility). */
export function buildSearchSqlFromTokens(
  tokens: string[],
  ctx?: SearchSqlContext,
): string {
  const capped = [...new Set(tokens.map((t) => t.toLowerCase()))].filter(
    (t) => t.length >= 2,
  );
  capped.splice(MAX_TOKEN_FALLBACK);

  if (capped.length === 0) {
    return assembleSelectOrderLimit(ctx, []);
  }

  const medical = medicalTermsCombinedOr(capped);
  return assembleSelectOrderLimit(ctx, [medical]);
}

/** OR across keywords + procedure hints; state/city; intents; rural hybrid; optional geo sort. */
export function buildSearchSqlFromRefinement(
  r: Refinement,
  ctx?: SearchSqlContext,
): string {
  const unique = uniqueRefinementTerms(r);
  const whereParts: string[] = [];

  if (unique.length > 0) {
    const medical = medicalTermsCombinedOr(unique);
    if (medical) whereParts.push(medical);
  }

  const sh = (r.stateHint ?? "").trim();
  if (sh) whereParts.push(stateClauseSql(sh));

  const ch = (r.cityHint ?? "").trim();
  if (ch) whereParts.push(cityClauseSql(ch));

  whereParts.push(...refinementIntentClauses(r));

  if (whereParts.length === 0) {
    return assembleSelectOrderLimit(ctx, []);
  }

  return assembleSelectOrderLimit(ctx, whereParts);
}
