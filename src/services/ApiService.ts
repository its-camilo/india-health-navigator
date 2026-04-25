import type { Facility, SearchResult } from "@/types/healthcare";

export type SearchFacilitiesOptions = {
  /** Optional user coordinates (degrees) for distance ordering on the server. */
  userLat?: number;
  userLng?: number;
};

/**
 * Live search hits POST /api/search (same origin with `vercel dev` or Vercel deploy).
 */
export class ApiService {
  static async searchFacilities(
    query: string,
    opts?: SearchFacilitiesOptions,
  ): Promise<SearchResult> {
    const body: Record<string, unknown> = { query };
    if (
      opts?.userLat != null &&
      opts.userLng != null &&
      Number.isFinite(opts.userLat) &&
      Number.isFinite(opts.userLng)
    ) {
      body.userLat = opts.userLat;
      body.userLng = opts.userLng;
    }

    const res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const errBody = (await res.json()) as { error?: string };
        if (errBody?.error) detail = errBody.error;
      } catch {
        /* ignore */
      }
      throw new Error(`Search failed (${res.status}): ${detail}`);
    }

    return res.json() as Promise<SearchResult>;
  }

  /** No server endpoint; resolve from in-memory search results in UI state. */
  static async getFacilityById(_id: number): Promise<Facility | undefined> {
    return undefined;
  }
}
