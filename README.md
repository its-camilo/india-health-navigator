# Welcome to your Lovable project

## Backend search API (Vercel)

The app expects `POST /api/search` with JSON `{ "query": string }` and returns a `SearchResult` (see `src/types/healthcare.ts`).

**Local dev (frontend + serverless together):** install the [Vercel CLI](https://vercel.com/docs/cli), copy `.env.example` to `.env`, fill in Databricks + OpenAI keys, then from the project root run:

```bash
vercel dev
```

That command serves the Vite frontend and the `/api/search` serverless route on the **same origin**, so `fetch("/api/search")` works. The API uses the Unity Catalog table defined in [`api/_lib/constants.ts`](api/_lib/constants.ts) (`TABLE_REF`).

The search pipeline is: **OpenAI intent refine** (optional) → **Databricks SQL** (OR keywords + optional state hint) → **OpenAI audit** (trust + evidence). Evidence quotes are verified server-side against each row’s `description`/`procedure` text.

**`maxDuration`:** the function requests up to **120s** (`api/search.ts` + `vercel.json`). Actual caps depend on your Vercel plan (e.g. Hobby with fluid compute may allow more); align `TIME.*` in `api/search.ts` so refine+SQL+audit stays under that budget.

**Optional env:** `API_USE_REFINE=0` skips the refine step (token-only SQL). `API_SEARCH_LOG_VERBOSE=0` disables `[api/search]` console logs.

Plain `npm run dev` only runs Vite and **does not** expose `/api`.

**Deploy:** set `DATABRICKS_HOST`, `DATABRICKS_PATH`, `DATABRICKS_TOKEN`, and `OPENAI_API_KEY` in the Vercel project Environment Variables.

**Smoke checks (Network tab):** valid POST returns `200` + JSON; misconfigured env returns `500` + `{ "error": ... }`; Databricks/Warehouse failures return `502`; `OPTIONS /api/search` returns `204` with CORS headers.

## Map tiles

This project now uses standard OpenStreetMap tiles in Leaflet.
For local development and low-traffic demos, the public tile service is usually enough.
For production traffic, use a tile provider or your own tile infrastructure and review the OpenStreetMap tile usage policy: https://operations.osmfoundation.org/policies/tiles/
