import type { CountryContext, Facility, SearchResult } from "@/types/healthcare";
import { MOCK_FACILITIES, MOCK_RED_ZONES } from "@/data/mockIndia";

/**
 * ApiService — single integration point.
 * To plug in your Vercel Serverless Function, set API_BASE_URL and
 * uncomment the fetch block in `searchFacilities`.
 */
const API_BASE_URL = ""; // e.g. "https://your-project.vercel.app/api"

export class ApiService {
  static async searchFacilities(
    query: string,
    context: CountryContext = "india",
  ): Promise<SearchResult> {
    // ===== LIVE BACKEND (uncomment when ready) =====
    // if (API_BASE_URL) {
    //   const res = await fetch(
    //     `${API_BASE_URL}/search?q=${encodeURIComponent(query)}&ctx=${context}`,
    //   );
    //   if (!res.ok) throw new Error(`Search failed: ${res.status}`);
    //   return res.json();
    // }

    // ===== MOCK PATH =====
    await new Promise((r) => setTimeout(r, 350)); // simulate latency

    const ranked = rankFacilities(MOCK_FACILITIES, query);
    return {
      query,
      facilities: ranked,
      redZones: MOCK_RED_ZONES,
      totalMatched: ranked.length,
    };
  }

  static async getFacilityById(id: number): Promise<Facility | undefined> {
    return MOCK_FACILITIES.find((f) => f.id === id);
  }
}

/* ---------- Local ranking (deterministic keyword match) ---------- */

function rankFacilities(all: Facility[], query: string): Facility[] {
  const q = query.toLowerCase().trim();
  if (!q) {
    return [...all].sort((a, b) => b.score - a.score);
  }

  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = all.map((f) => {
    const haystack =
      `${f.name} ${f.state} ${f.district} ${f.capabilities.join(" ")}`.toLowerCase();
    let relevance = 0;
    for (const t of tokens) {
      if (haystack.includes(t)) relevance += 3;
    }
    // Specialty intent boosts
    if (q.includes("rural") && f.beds < 300) relevance += 2;
    if (q.includes("emergency") && f.capabilities.some((c) => /ICU|Trauma/i.test(c))) relevance += 2;
    if (q.includes("trauma") && f.capabilities.includes("Trauma")) relevance += 3;
    if (q.includes("icu") && f.capabilities.includes("ICU")) relevance += 3;
    if (q.includes("cardio") && f.capabilities.includes("Cardiology")) relevance += 3;
    if (q.includes("pediatr") && f.capabilities.includes("Pediatrics")) relevance += 3;

    return { f, relevance };
  });

  return scored
    .sort((a, b) => b.relevance - a.relevance || b.f.score - a.f.score)
    .map((s) => s.f);
}
