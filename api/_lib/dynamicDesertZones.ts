import type { Refinement } from "./buildSql.js";
import { slog } from "./log.js";
import {
  isWithinIndiaBounds,
  resolveStateCentroid,
} from "./stateCentroids.js";

/** Context from refine step + request body for prompt-aligned desert detection. */
export interface SearchGeoContext {
  refinement: Refinement | null;
  refineSource: "openai" | "token_fallback" | "skipped";
  userLat: number | null;
  userLng: number | null;
  queryPreview: string;
}

export type RedZoneKind = "critical" | "gap" | "interstitial";

export interface RedZone {
  id: number;
  name: string;
  center: [number, number];
  radiusKm: number;
  reason: string;
  kind: RedZoneKind;
}

export interface DesertFacility {
  name: string;
  lat: number;
  lng: number;
  state: string;
  district: string;
  score: number;
  inconsistencies: string[];
}

const REASON_MAX = 280;
const GAP_RADIUS_KM_DEFAULT = 85;

/** Defaults: detect compact empty stretches between result clusters (tune via env to relax). */
const INTERSTITIAL_CLUSTER_EPS_KM_DEFAULT = 32;
const INTERSTITIAL_PAIR_MIN_KM_DEFAULT = 38;
const INTERSTITIAL_CLEARANCE_KM_DEFAULT = 14;

function envNum(key: string, def: number): number {
  const raw = process.env[key]?.trim();
  if (!raw) return def;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : def;
}

function norm(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function stateMatches(facilityState: string, hint: string | null): boolean {
  if (!hint) return true;
  const h = norm(hint);
  const f = norm(facilityState);
  if (!f) return false;
  return f.includes(h) || h.includes(f);
}

function cityMatches(district: string, hint: string | null): boolean {
  if (!hint) return true;
  const h = norm(hint);
  const d = norm(district);
  if (!h) return true;
  return d.includes(h) || h.includes(d);
}

function filterCandidates(
  facilities: DesertFacility[],
  geo: SearchGeoContext,
): DesertFacility[] {
  const r = geo.refinement;
  let out = facilities.filter(
    (f) => Number.isFinite(f.lat) && Number.isFinite(f.lng),
  );
  if (r?.stateHint) {
    out = out.filter((f) => stateMatches(f.state, r.stateHint));
  }
  if (r?.cityHint) {
    out = out.filter((f) => cityMatches(f.district, r.cityHint));
  }
  return out;
}

function truncate(s: string, max: number): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function shortName(name: string, max = 42): string {
  const t = name.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function inconsistencySnippet(f: DesertFacility): string {
  for (const line of f.inconsistencies) {
    const s = String(line).trim();
    if (s.length > 0) return s.slice(0, 140);
  }
  return "";
}

function resolveGapCenter(geo: SearchGeoContext): [number, number] | null {
  const sh = geo.refinement?.stateHint?.trim();
  if (sh) {
    const c = resolveStateCentroid(sh);
    if (c) return c;
  }
  const ulat = geo.userLat;
  const ulng = geo.userLng;
  if (
    ulat != null &&
    ulng != null &&
    Number.isFinite(ulat) &&
    Number.isFinite(ulng) &&
    isWithinIndiaBounds(ulat, ulng)
  ) {
    return [ulat, ulng];
  }
  return null;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Connected components: edge if haversine <= epsKm. */
function clusterComponents(
  points: DesertFacility[],
  epsKm: number,
): DesertFacility[][] {
  const n = points.length;
  if (n === 0) return [];
  const visited = new Array(n).fill(false);
  const clusters: DesertFacility[][] = [];

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    const comp: DesertFacility[] = [];
    const stack = [i];
    visited[i] = true;
    while (stack.length) {
      const u = stack.pop()!;
      comp.push(points[u]);
      for (let v = 0; v < n; v++) {
        if (visited[v]) continue;
        if (
          haversineKm(
            points[u].lat,
            points[u].lng,
            points[v].lat,
            points[v].lng,
          ) <= epsKm
        ) {
          visited[v] = true;
          stack.push(v);
        }
      }
    }
    clusters.push(comp);
  }
  return clusters;
}

function centroidCoords(pts: DesertFacility[]): [number, number] {
  const lat = pts.reduce((s, p) => s + p.lat, 0) / pts.length;
  const lng = pts.reduce((s, p) => s + p.lng, 0) / pts.length;
  return [lat, lng];
}

function minDistKmToFacilities(
  lat: number,
  lng: number,
  facs: DesertFacility[],
): number {
  let m = Infinity;
  for (const f of facs) {
    m = Math.min(m, haversineKm(lat, lng, f.lat, f.lng));
  }
  return m;
}

/** True if some non-critical facility (score >= threshold) lies inside the zone disk. */
function zoneContainsNonCriticalFacility(
  zone: RedZone,
  checkFacs: DesertFacility[],
  criticalThreshold: number,
): boolean {
  const [clat, clng] = zone.center;
  const r = zone.radiusKm;
  for (const f of checkFacs) {
    if (!Number.isFinite(f.lat) || !Number.isFinite(f.lng)) continue;
    if (f.score < criticalThreshold) continue;
    if (haversineKm(f.lat, f.lng, clat, clng) <= r) return true;
  }
  return false;
}

function filterZonesByNonCriticalOverlap(
  zones: RedZone[],
  checkList: DesertFacility[],
  criticalThreshold: number,
): { zones: RedZone[]; dropped: number } {
  const kept = zones.filter(
    (z) => !zoneContainsNonCriticalFacility(z, checkList, criticalThreshold),
  );
  const dropped = zones.length - kept.length;
  const renumbered = kept.map((z, i) => ({ ...z, id: i + 1 }));
  return { zones: renumbered, dropped };
}

function buildInterstitialZones(
  candidates: DesertFacility[],
  geo: SearchGeoContext,
  auditLine: string,
  startId: number,
): RedZone[] {
  const clusterEps = envNum(
    "API_INTERSTITIAL_CLUSTER_EPS_KM",
    INTERSTITIAL_CLUSTER_EPS_KM_DEFAULT,
  );
  const pairMinKm = envNum(
    "API_INTERSTITIAL_PAIR_MIN_KM",
    INTERSTITIAL_PAIR_MIN_KM_DEFAULT,
  );
  const clearanceKm = envNum(
    "API_INTERSTITIAL_CLEARANCE_KM",
    INTERSTITIAL_CLEARANCE_KM_DEFAULT,
  );
  const maxZones = Math.max(
    0,
    Math.min(8, Math.floor(envNum("API_MAX_INTERSTITIAL_ZONES", 4))),
  );
  if (candidates.length < 2 || maxZones === 0) return [];

  const clusters = clusterComponents(candidates, clusterEps);
  if (clusters.length < 2) return [];

  const centroids = clusters.map(centroidCoords);
  type Pair = { i: number; j: number; d: number };
  const pairs: Pair[] = [];
  for (let i = 0; i < centroids.length; i++) {
    for (let j = i + 1; j < centroids.length; j++) {
      const [la, lna] = centroids[i];
      const [lb, lnb] = centroids[j];
      const d = haversineKm(la, lna, lb, lnb);
      if (d >= pairMinKm) pairs.push({ i, j, d });
    }
  }
  pairs.sort((a, b) => b.d - a.d);

  const stateLabel =
    geo.refinement?.stateHint?.trim() ||
    candidates[0]?.state?.trim() ||
    "Search area";

  const out: RedZone[] = [];
  let id = startId;
  const tryLimit = Math.min(pairs.length, maxZones * 10);

  for (let p = 0; p < tryLimit && out.length < maxZones; p++) {
    const { i, j, d } = pairs[p]!;
    const [la, lna] = centroids[i]!;
    const [lb, lnb] = centroids[j]!;
    const midLat = (la + lb) / 2;
    const midLng = (lna + lnb) / 2;
    if (minDistKmToFacilities(midLat, midLng, candidates) < clearanceKm) {
      continue;
    }
    const radiusKm = Math.round(
      Math.min(Math.max(d * 0.22, 14), 55),
    );
    const base = `Compact gap between clusters in this search (${d.toFixed(0)}km between group centroids; not a verified population void). No listing lies within ${clearanceKm}km of this midpoint.`;
    const reason = truncate(
      auditLine ? `${auditLine} ${base}` : base,
      REASON_MAX,
    );
    out.push({
      id: id++,
      name: `Interstitial gap · ${stateLabel}`,
      center: [midLat, midLng],
      radiusKm,
      reason,
      kind: "interstitial",
    });
  }
  return out;
}

/**
 * Medical desert rings: (1) critical-trust listings; (2) prompt data gap;
 * (3) interstitial gaps between geographic clusters in the result set.
 */
export function buildDynamicDesertZones(
  facilities: DesertFacility[],
  auditRedZoneReason: string | undefined,
  geo: SearchGeoContext,
): RedZone[] {
  const criticalMax = Math.min(
    20,
    Math.max(1, Math.floor(envNum("API_MAX_CRITICAL_DESERT_ZONES", 10))),
  );
  const criticalThreshold = envNum("API_CRITICAL_SCORE_THRESHOLD", 30);
  const criticalRadiusKm = envNum("API_DESERT_CRITICAL_RADIUS_KM", 15);
  const gapRadiusKm = envNum("API_DESERT_GAP_RADIUS_KM", GAP_RADIUS_KM_DEFAULT);

  const candidates = filterCandidates(facilities, geo);
  const hasGeoIntent = Boolean(
    geo.refinement?.stateHint?.trim() || geo.refinement?.cityHint?.trim(),
  );

  const auditLine =
    typeof auditRedZoneReason === "string" && auditRedZoneReason.trim().length > 0
      ? auditRedZoneReason.trim()
      : "";

  const zones: RedZone[] = [];
  let nextId = 1;

  if (candidates.length === 0 && hasGeoIntent) {
    const center = resolveGapCenter(geo);
    if (center) {
      const label =
        geo.refinement?.stateHint?.trim() ||
        geo.refinement?.cityHint?.trim() ||
        "Search area";
      const reason = truncate(
        `No facilities matched the dataset for this geographic filter (not a census claim). Query context: ${geo.queryPreview}.${auditLine ? ` Audit note: ${auditLine}` : ""}`,
        REASON_MAX,
      );
      zones.push({
        id: nextId++,
        name: `Data gap · ${label}`,
        center,
        radiusKm: Math.round(gapRadiusKm),
        reason,
        kind: "gap",
      });
      const checkListGap =
        candidates.length > 0 ? candidates : filterCandidates(facilities, geo);
      const gapConsistency = filterZonesByNonCriticalOverlap(
        zones,
        checkListGap,
        criticalThreshold,
      );
      slog("6_desert_zones", {
        mode: "prompt_gap",
        zoneCount: gapConsistency.zones.length,
        interstitialCount: 0,
        zonesDroppedConsistency: gapConsistency.dropped,
        refineSource: geo.refineSource,
      });
      return gapConsistency.zones;
    }
    slog("6_desert_zones", {
      mode: "prompt_gap_unresolved",
      stateHint: geo.refinement?.stateHint ?? null,
      refineSource: geo.refineSource,
    });
    return [];
  }

  const critical = candidates
    .filter((f) => f.score < criticalThreshold)
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name))
    .slice(0, criticalMax);

  for (const f of critical) {
    const inc = inconsistencySnippet(f);
    const local = `Trust score ${f.score} (critical).${inc ? ` Flag: ${inc}` : ""}`;
    const reason = truncate(
      auditLine ? `${auditLine} ${local}` : local,
      REASON_MAX,
    );
    zones.push({
      id: nextId++,
      name: `Critical listing · ${shortName(f.name)}`,
      center: [f.lat, f.lng],
      radiusKm: Math.round(criticalRadiusKm),
      reason,
      kind: "critical",
    });
  }

  const interstitial = buildInterstitialZones(
    candidates,
    geo,
    auditLine,
    nextId,
  );
  zones.push(...interstitial);

  const checkList =
    candidates.length > 0 ? candidates : filterCandidates(facilities, geo);
  const { zones: finalZones, dropped: zonesDroppedConsistency } =
    filterZonesByNonCriticalOverlap(zones, checkList, criticalThreshold);

  const interstitialCount = finalZones.filter((z) => z.kind === "interstitial").length;
  const criticalZonesReturned = finalZones.filter((z) => z.kind === "critical").length;
  const mode =
    criticalZonesReturned && interstitialCount
      ? "critical_and_interstitial"
      : criticalZonesReturned
        ? "critical_pins"
        : interstitialCount
          ? "interstitial_only"
          : "none";

  slog("6_desert_zones", {
    mode,
    zoneCount: finalZones.length,
    candidateCount: candidates.length,
    criticalCount: critical.length,
    criticalZonesReturned,
    interstitialCount,
    zonesDroppedConsistency,
    interstitialClusterEpsKm: envNum(
      "API_INTERSTITIAL_CLUSTER_EPS_KM",
      INTERSTITIAL_CLUSTER_EPS_KM_DEFAULT,
    ),
    interstitialPairMinKm: envNum(
      "API_INTERSTITIAL_PAIR_MIN_KM",
      INTERSTITIAL_PAIR_MIN_KM_DEFAULT,
    ),
    interstitialClearanceKm: envNum(
      "API_INTERSTITIAL_CLEARANCE_KM",
      INTERSTITIAL_CLEARANCE_KM_DEFAULT,
    ),
    interstitialMaxZones: Math.max(
      0,
      Math.min(8, Math.floor(envNum("API_MAX_INTERSTITIAL_ZONES", 4))),
    ),
    criticalThreshold,
    criticalRadiusKm,
    refineSource: geo.refineSource,
  });

  return finalZones;
}
