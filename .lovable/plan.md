## Healthcare Crisis Mapping Dashboard — India

A professional, institutional-style dashboard that surfaces "medical deserts" and verifies hospital capabilities across India, with full agentic traceability for every Trust Score.

---

### 1. Visual language

- **Theme:** Dark mode, institutional (Databricks / World Bank inspired).
- **Palette (HSL tokens in `index.css`):**
  - Background: deep navy/slate
  - Surfaces: slate-800/900 with subtle borders
  - Primary: cool cyan-blue accent
  - Status colors as semantic tokens: `--trust-high` (green >80), `--trust-mid` (yellow 50–80), `--trust-low` (orange 30–50), `--trust-critical` (red <30).
- **Typography:** Inter / system sans, tight tracking on headings.
- **Components:** Shadcn (Card, Dialog, Badge, Button, Input, ScrollArea, Switch, Tooltip).
- **Icons:** Lucide React (Activity, MapPin, AlertTriangle, ShieldCheck, Stethoscope, Search, Globe, Quote).

---

### 2. Pages & layout

**Route `/` — single page, two states managed by React state.**

**State A — Landing / Search**
- Centered hero on dark gradient backdrop.
- Title: "India Healthcare Crisis Map" + subtitle on medical deserts.
- Large search input, placeholder: *"Describe your medical emergency or facility need (e.g., 'Emergency appendectomy with part-time specialists in Rural Bihar')."*
- 3–4 example query chips below the input.
- Footer: "Simulate Country Context" switch (default India).

**State B — Dashboard (after search submit)**
- Top bar: compact search, result count, country-context switch, reset button.
- **Split view:**
  - **Left sidebar (~380px, scrollable):** "Top 10 Recommended Facilities" ranked by Trust Score. Each row = colored score badge, name, district/state, mini evidence snippet, AlertTriangle icon if Truth Gap exists. Click selects facility (highlights pin + opens modal).
  - **Map area (fills remaining width):** dark-themed Leaflet map of India with Trust Score pins and red-zone polygons.

---

### 3. Map (react-leaflet, no token)

- Library: `react-leaflet` + `leaflet`.
- **Tiles:** CartoDB *Dark Matter* (free, professional dark style, no API key).
- **Pins:** custom `divIcon` circles colored by Trust Score bucket (green/yellow/orange/red), subtle glow ring; selected pin pulses.
- **Red Zones (Medical Deserts):** semi-transparent red `Circle` overlays (`fillOpacity ≈ 0.25`, dashed stroke) centered on desert coordinates with km radius.
- Initial view: centered on India (~22.5°N, 80°E), zoom 5.
- Clicking a pin opens the Traceability Modal.

---

### 4. Traceability Modal (the "Why")

Opens via Shadcn `Dialog` from pin or list click.

- **Header:** facility name, location, capability tags (ICU, Surgery, Pediatrics…).
- **Trust Score Gauge:** circular SVG progress ring colored by bucket, big numeric score in center, label ("High Trust" / "Caution" / "Unverified" / "Critical").
- **AI Verbatim Evidence (multi-source ready):** the `EvidenceBlock` component **maps over `evidence[]` and renders one quote card per entry**, so an upstream Databricks/OpenAI agent returning N validation sources will display N stacked cards. Each card shows:
  - Source label badge (e.g., "MoH Report 2023", "District Health Survey", "OpenAI Verifier").
  - Verbatim quote with the `highlight` substring visually highlighted.
  - Optional confidence/timestamp meta line.
  - Empty state if `evidence.length === 0` ("No corroborating sources found").
  - Scrollable container so 5+ citations stay usable.
- **Truth Gap warnings:** red alert card listing inconsistencies (e.g., *"Facility claims ICU but lists 0 doctors"*) — shown when score < 50 or `inconsistencies` array is non-empty.
- **Footer:** distance, last verified date, "View raw report" stub button.

---

### 5. Data layer (swap-ready for Vercel)

Single source of truth: **`src/services/ApiService.ts`** + a **`useHealthcareData(query, countryContext)`** hook.

- `ApiService.searchFacilities(query, ctx)` → returns `{ facilities, redZones, query }`.
- Internally reads from `src/data/mockIndia.ts` and applies a deterministic keyword filter/rank (state, specialty, "rural", "emergency", etc.).
- One config constant `API_BASE_URL` at top — swapping mock for Vercel becomes:
  ```ts
  // return mockSearch(query);
  return fetch(`${API_BASE_URL}/search?q=${query}`).then(r => r.json());
  ```
- Hook handles loading/error; components never touch mock data directly.

**Facility schema:**
```ts
{ id, name, lat, lng, state, district, score,
  capabilities: string[], doctors: number, beds: number,
  evidence: { source: string; quote: string; highlight?: string; confidence?: number; timestamp?: string }[],
  inconsistencies: string[], lastVerified: string }
```
The `evidence` array is intentionally unbounded — UI renders all entries.

**Red zone schema:** `{ id, name, center: [lat,lng], radiusKm, reason }`.

---

### 6. Mock dataset (~50 facilities, real Indian hospitals)

Curated across Bihar, UP, Rajasthan, MP, Jharkhand, Odisha, NE states + a few high-trust metros for contrast.

- High-trust examples: AIIMS Patna, IGIMS Patna, SGPGI Lucknow, KGMU Lucknow, SMS Jaipur, AIIMS Delhi — each with **2–3 evidence entries from different sources** to exercise multi-citation rendering.
- Mid/low: district hospitals in Sheohar, Kishanganj, Bahraich, Shravasti, Balrampur, Barwani, Nabarangpur, etc.
- **At least 2 deliberately contradictory entries** for Truth Gap demo:
  - *Saharsa Sub-Divisional Hospital* — claims 24/7 ICU but DHS 2023 lists 0 ICU beds and 1 MBBS doctor (two conflicting evidence entries shown side-by-side).
  - *Madhepura CHC* — listed as trauma-ready but no surgeon assigned and ambulance non-functional per audit.
- **6–8 red zones** over genuine medical-desert clusters (Koshi belt Bihar, Bundelkhand, Kalahandi-Balangir-Koraput, Dang Gujarat, parts of Arunachal).

---

### 7. State management

- Local React state in `pages/Index.tsx` for `query`, `results`, `selectedFacility`, `countryContext`.
- Lightweight `SearchContext` so map and sidebar share `selectedFacility` without prop drilling.
- TanStack Query (already installed) used inside `useHealthcareData` so the future fetch swap inherits caching/loading.

---

### 8. File plan

```text
src/
  pages/Index.tsx                  // landing ↔ dashboard switch
  components/
    SearchHero.tsx                 // landing search
    DashboardLayout.tsx            // top bar + split view
    FacilitySidebar.tsx            // top-10 list
    FacilityListItem.tsx
    IndiaMap.tsx                   // react-leaflet map
    TrustPin.tsx                   // divIcon factory
    RedZoneLayer.tsx
    TraceabilityModal.tsx
    TrustGauge.tsx                 // SVG circular gauge
    EvidenceBlock.tsx              // maps over evidence[] → N cards
    EvidenceCard.tsx               // single citation renderer
    TruthGapAlert.tsx
    CountryContextToggle.tsx
  services/ApiService.ts
  hooks/useHealthcareData.ts
  data/mockIndia.ts                // ~50 facilities + red zones
  types/healthcare.ts
  lib/trust.ts                     // score → bucket/color helpers
index.css                          // dark theme tokens + trust colors
tailwind.config.ts                 // trust color tokens
```

Dependencies to add: `leaflet`, `react-leaflet`, `@types/leaflet`.

---

### 9. Out of scope

- Real backend / live Vercel function (stubbed, ready to plug in).
- Auth, persistence, multi-country datasets beyond the India context toggle.
- Mapbox (swapped for Leaflet + dark CartoDB tiles per your choice).
