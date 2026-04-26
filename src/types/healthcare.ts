export type TrustBucket = "high" | "mid" | "low" | "critical";

export interface EvidenceItem {
  source: string;
  quote: string;
  highlight?: string;
  confidence?: number;
  timestamp?: string;
}

export interface Facility {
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
  /** Present when results come from live API (full Delta row, JSON-safe). */
  sourceRow?: Record<string, unknown>;
  /** When API_EXCEL_ROW_COLUMN is configured and the row has that field. */
  excelRow?: string | number | null;
  /** Short explanation of the trust score from the audit model. */
  trustSummary?: string;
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

export interface SearchResult {
  query: string;
  facilities: Facility[];
  redZones: RedZone[];
  /** NGO-oriented recommendations from a dedicated LLM pass (may be empty). */
  ngoRecommendations: string[];
  totalMatched: number;
}
