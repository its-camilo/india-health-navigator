# India Health Navigator

**Agentic healthcare intelligence for India** — natural-language search over 10,000+ facility records, trust scoring with evidence, and **dynamic medical desert mapping** on an interactive India map.

Built for **Serving a Nation · Challenge 03** — *Building Agentic Healthcare Maps for 1.4 Billion Lives* — in collaboration with the **MIT Club of Northern California** and the **MIT Club of Germany**, powered by the **Databricks Data Intelligence Platform**, as part of **Hack-Nation × World Bank Youth Summit · Global AI Hackathon 2026**.

---

## Why this exists

In India, access to care is often a **discovery and coordination** problem, not only a lack of facilities. Families may travel long distances only to find missing equipment, unavailable specialties, or data that does not match reality. This project is a **reasoning layer** on top of messy facility data: it helps users **find**, **verify**, and **trust** options faster, and surfaces **where the dataset suggests risk or geographic gaps** in the current search context.

---

## What the app does (MVP alignment)

| Challenge theme | How this repo delivers |
|-----------------|-------------------------|
| **Massive unstructured extraction** | Facility rows are read from **Databricks SQL** (Unity Catalog); free-text fields feed retrieval and audit. |
| **Multi-attribute reasoning** | **OpenAI refine** interprets intent (optional); SQL combines structured filters with text search; **OpenAI audit** scores trust and extracts capabilities against row text. |
| **Trust scorer** | Each facility gets a **trust score** with **inconsistency flags** when claims and structured signals disagree (e.g. advanced surgery without supporting staff signals). |
| **Agentic traceability** | **Evidence quotes** are checked server-side against the row’s description/procedure text so citations cannot drift from the source. |
| **Dynamic crisis mapping** | **Leaflet** map of India with facility pins, **medical desert rings** (critical listings, data gaps, **interstitial** gaps between result clusters), and NGO-oriented briefing text. |

Stretch items such as **MLflow 3** tracing UI, a separate **validator agent**, and **PIN-code–level** desert polygons are natural extensions; the current stack is optimized for a **demo-ready Vercel + Databricks + OpenAI** path.

---

## Architecture (high level)

```mermaid
flowchart LR
  subgraph client [Browser]
    UI[Vite React UI]
  end
  subgraph vercel [Vercel]
    API["POST /api/search"]
  end
  subgraph data [Data and models]
    DB[Databricks SQL Warehouse]
    OAI[OpenAI APIs]
  end
  UI --> API
  API --> DB
  API --> OAI
```

1. **Frontend** (`src/`): search UI, map, trust gauges, traceability modal, evidence blocks.  
2. **API** (`api/search.ts`): CORS-safe handler; orchestrates refine → SQL → audit → optional NGO briefing.  
3. **Libraries** (`api/_lib/`): SQL builder, desert zone logic, intent refinement, NGO briefing, logging. (The Databricks client is used directly in `api/search.ts`.)  
4. **Table reference**: `api/_lib/constants.ts` (`TABLE_REF`) — default targets the hackathon India large table.

---

## Prerequisites

- **Node.js 20+**
- **Databricks** SQL warehouse (host, HTTP path, personal access token)
- **OpenAI** API key
- **Vercel** account (for deployment) and optionally [Vercel CLI](https://vercel.com/docs/cli) for local full-stack dev

---

## Environment variables

Copy [`.env.example`](.env.example) to `.env` and fill in at least:

| Variable | Purpose |
|----------|---------|
| `DATABRICKS_HOST` | Workspace hostname |
| `DATABRICKS_PATH` | SQL warehouse HTTP path |
| `DATABRICKS_TOKEN` | Personal access token |
| `OPENAI_API_KEY` | Refine, audit, and NGO briefing |

Optional tuning (see comments in `.env.example`): model overrides, `API_USE_REFINE=0`, desert ring thresholds, audit row limits, etc.

---

## Local development

### Option A — Full stack (recommended)

Uses one origin so `fetch("/api/search")` works without proxies.

```bash
npm install
cp .env.example .env
# Edit .env with real secrets

npx vercel dev
```

Open the URL Vercel prints (often `http://localhost:3000`). This serves the **Vite app** and **serverless `/api/search`** together.

### Option B — Frontend only

```bash
npm install
npm run dev
```

Vite runs alone; **`/api/search` is not available** unless you proxy or use Option A.

### Production build (smoke test)

```bash
npm run build
npm run preview
```

---

## Deploying to Vercel

Follow these steps once per project (or per team member deploying their fork).

### 1. Push the repository

Ensure the project is in a **Git** remote (GitHub, GitLab, or Bitbucket) that Vercel can access.

### 2. Import the project in Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New…** → **Project**.  
2. **Import** your Git repository.  
3. Vercel should detect **Vite**; confirm settings match the repo:
   - **Framework Preset:** Vite (or leave auto-detect).
   - **Build Command:** `npm run build` (already in [`vercel.json`](vercel.json)).
   - **Output Directory:** `dist` (already set in `vercel.json`).
   - **Install Command:** `npm install` (default).

Root directory should be the repository root (where `package.json` and `vercel.json` live).

### 3. Configure environment variables

In the Vercel project: **Settings → Environment Variables**. Add (for **Production** and **Preview** at minimum):

- `DATABRICKS_HOST`
- `DATABRICKS_PATH`
- `DATABRICKS_TOKEN`
- `OPENAI_API_KEY`

Paste the same values you use locally in `.env`. Redeploy after any change.

Optional: duplicate optional keys from `.env.example` if you tune models or timeouts.

### 4. Deploy

Click **Deploy**. The first build runs `npm run build`; the `api/search.ts` function is deployed as a **Node** serverless route at **`/api/search`**.

### 5. Smoke test the live site

- Open the production URL.  
- Run a search; in **DevTools → Network**, confirm `POST /api/search` returns **200** and JSON with `facilities` and `redZones`.  
- **500** with `{ "error": ... }` usually means missing or invalid env on Vercel.  
- **502** often indicates Databricks connectivity or warehouse issues (check host/path/token and warehouse state).

### 6. Serverless duration

[`vercel.json`](vercel.json) sets `maxDuration` to **120** seconds for `api/search.ts`. Keep the `TIME.*` budget inside `api/search.ts` aligned with your plan limits. Hobby vs Pro limits differ; see [Vercel function limits](https://vercel.com/docs/functions/runtimes#max-duration).

### 7. Map tiles (production courtesy)

The map uses **OpenStreetMap** tiles via Leaflet. For demos this is usually fine; for sustained traffic, switch to a commercial tile provider or self-hosted tiles and comply with the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/).

---

## API contract

**`POST /api/search`** with JSON body:

```json
{ "query": "string", "userLat": null, "userLng": null }
```

Response shape: **`SearchResult`** in [`src/types/healthcare.ts`](src/types/healthcare.ts) — `query`, `facilities`, `redZones`, `ngoRecommendations`, `totalMatched`.

---

## Evaluation rubric (how judges can test quickly)

1. **Discovery and verification** — Run diverse queries; inspect trust scores, inconsistencies, and evidence that quotes real row text.  
2. **IDP / unstructured** — Queries that depend on notes and equipment language, not only keywords.  
3. **Social impact** — Map deserts, critical rings, NGO briefing copy.  
4. **UX and transparency** — Traceability modal, trust UI, readable errors when the API fails.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server only |
| `npx vercel dev` | Frontend + `/api/search` locally |
| `npm run build` | Production client bundle |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |

---

## License and attribution

Dataset and hackathon branding belong to their respective organizers (**Databricks**, **Hack-Nation**, **World Bank Youth Summit**, **Virtue Foundation** schema/dataset naming as applicable). This repository is a **participant implementation** for educational and competition use; adapt licensing to your team’s submission rules.

---

*Near enough is not good enough at 1.4 billion people — this tool is a small step toward **equitable healthcare discovery** with transparent, agent-assisted reasoning.*
