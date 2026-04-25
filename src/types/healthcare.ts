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
}

export interface RedZone {
  id: number;
  name: string;
  center: [number, number];
  radiusKm: number;
  reason: string;
}

export interface SearchResult {
  query: string;
  facilities: Facility[];
  redZones: RedZone[];
  totalMatched: number;
}

export type CountryContext = "india" | "global";
