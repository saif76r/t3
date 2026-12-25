# KrishiGuide Scientific Crop Simulation Architecture (FAO AquaCrop-OSPy)

## 1. Existing Architecture Analysis

Before this migration, this workspace contained:

- **Frontend:** React + Vite + TypeScript SPA (`src/components/YieldMaxWizard.tsx`, etc.).
- **Node/Vercel API layer:** Express dev/prod entry (`server.ts`) and Vercel serverless functions (`api/gemini/*.ts`).
- **Persistence:** Firebase Firestore (`firebase-blueprint.json`, `firestore.rules`) with per-farmer collections under `/farmers/{userId}/...`.
- **AI Advice:** Server-side Gemini endpoint (`api/gemini/yield-advice.ts`) using `GEMINI_API_KEY`.
- **Legacy Yield Growth calculation:** Client-side arbitrary rule-based scoring (`base 91`, fixed soil/irrigation penalties, `efficiency = score / 118`). That scoring logic has been **removed** from `src/components/YieldMaxWizard.tsx`.
- **Python Backend:** There was no Python FastAPI codebase inside this repository (the external Render service `agriii-r5zg.onrender.com` lives in a separate repo). This migration adds a self-contained `scientific_engine/` FastAPI service ready for Render deployment.

## 2. Proposed Integration Architecture

```text
React + Vite Frontend (src/components/YieldMaxWizard.tsx)
  └─ src/services/scientificEngineClient.ts
       │
       ▼  Same-origin requests (/api/science/*)
Node/Express (server.ts) or Vercel Functions (api/science/*.ts)
  └─ api/science/_proxy.ts  (SSRF-safe allowlist proxy to SCIENTIFIC_ENGINE_URL)
       │
       ▼  HTTPS (server-to-server)
Python FastAPI Service on Render (scientific_engine/main.py)
  ├─ crop_registry/registry.py      # 8 crops, BRRI rice cultivars, strict compatibility flags
  ├─ soil/srdi_profiles.py          # SRDI-aligned FAO reference hydraulic profiles
  ├─ weather/nasa_power.py          # NASA POWER daily fetcher + BMD integration slot
  ├─ weather/fao56_eto.py           # FAO-56 Penman-Monteith Eq. 6 + wind Eq. 47
  ├─ aquacrop/runner.py             # Official AquaCrop-OSPy AquaCropModel runner
  ├─ scenarios/comparator.py        # 3 separate runs: current, improved irrigation, optimized
  ├─ calibration/runner.py          # BRRI/BARI field-trial split guard & acceptance rules
  ├─ validation/metrics.py          # RMSE, MAE, R², NRMSE (%), PBIAS (%)
  └─ store.py                       # Bounded LRU store + optional JSON dir persistence

Separated AI Advice Layer:
  Frontend sends ONLY verified AquaCrop outputs (read-only) to POST /api/gemini/yield-advice.
  Gemini translates/interprets simulation outputs into Bangla/English farmer advice and
  is strictly prohibited from inventing or modifying yield, biomass, HI, WP, cultivar
  parameters, or pesticide dosages.
```

### Non-Negotiable Scientific Integrity Rules

- **No fabricated numbers:** If `SCIENTIFIC_ENGINE_URL` is unset or `aquacrop` is unavailable, `/api/science/*` returns HTTP `503` — never a fallback heuristic score.
- **No copied crop parameters:** Unsupported crops (`banana`, `brinjal`, `cucumber`) return HTTP `422` (`unsupported_crop`) and display transparently as unsupported in the UI.
- **No false validation claims:** All BRRI rice cultivars and other supported FAO-default crops are explicitly flagged `unvalidated_default_fao` until held-out BRRI/BARI field trials satisfy validation thresholds.

## 3. Required Dependencies

### Python (`requirements.txt`)
- `fastapi>=0.115.0`, `uvicorn[standard]>=0.30.0`, `pydantic>=2.7.0`
- `httpx>=0.27.0`, `numpy>=1.26.0`, `pandas>=2.2.0`
- `aquacrop>=2.2.0` (official Python port of FAO AquaCrop — AquaCrop-OSPy)
- `pytest>=8.0.0`, `pytest-asyncio>=0.23.0`

### Node/Frontend
No new npm packages were added; existing React, Vite, TypeScript, Tailwind CSS, Express, and `@google/genai` dependencies are reused.

## 4. API Endpoints

All endpoints are served by FastAPI (`scientific_engine/main.py`) and proxied same-origin by `server.ts` and `api/science/*.ts` (with `vercel.json` rewrites for dynamic path params):

| Method | Path | Behavior |
|---|---|---|
| `GET` | `/health` | Render health check |
| `GET` | `/api/science/crops` | Full crop registry with AquaCrop compatibility & validation status |
| `GET` | `/api/science/crops/{id}/cultivars` | Cultivar entries, parameter versions, provenance & status |
| `GET` | `/api/science/soil-profiles` | SRDI-aligned FAO reference hydraulic soil profiles |
| `POST` | `/api/science/simulate` | Runs AquaCrop-OSPy simulation; returns yield, biomass, HI, WP, water stress, growth timeline, quality & version metadata (`422` for unsupported crops or invalid inputs, `502` on weather failure, `503` if AquaCrop unavailable) |
| `POST` | `/api/science/scenarios` | Runs 3 separate simulations (`current_practice`, `improved_irrigation`, `optimized_management`) and computes deltas only from valid outputs |
| `GET` | `/api/science/results/{id}` | Retrieves a stored simulation result by ID (`404` if missing) |

### Environment Variables

- `SCIENTIFIC_ENGINE_URL` (Node/Vercel server-side only; documented in `.env.example`): HTTPS base URL of the deployed Render FastAPI service (or `http://localhost:...` for local dev). Never exposed directly to the browser.
- `ALLOWED_ORIGINS` (Render FastAPI): Comma-separated allowed CORS origins.
- `SCIENCE_RESULTS_DIR` (Render FastAPI, optional): Directory for persisted JSON simulation results (defaults to `/tmp/krishiguide_science_results` in `render.yaml`).
- `GEMINI_API_KEY` (Node/Vercel server-side only): Powers `api/gemini/yield-advice.ts`.

## 5. Crop Registry & Compatibility Matrix

| Crop ID | AquaCrop Name | Status | Notes |
|---|---|---|---|
| `rice` | `PaddyRice` | Primary supported (`unvalidated_default_fao`) | 6 BRRI cultivars: `brri_dhan28`, `brri_dhan29`, `brri_dhan49`, `brri_dhan87`, `brri_dhan89`, `bangabandhu_dhan100` |
| `wheat` | `Wheat` | `supported_default_fao` | FAO default only; awaiting BARI calibration |
| `maize` | `Maize` | `supported_default_fao` | FAO default only; awaiting BARI calibration |
| `potato` | `Potato` | `supported_default_fao` | FAO default only; awaiting BARI calibration |
| `tomato` | `Tomato` | `supported_default_fao` | FAO default only; awaiting BARI calibration |
| `banana` | — | `unsupported` (HTTP `422`) | No validated AquaCrop-OSPy parameterization; zero copied params |
| `brinjal` | — | `unsupported` (HTTP `422`) | No validated AquaCrop-OSPy parameterization; zero copied params |
| `cucumber` | — | `unsupported` (HTTP `422`) | No validated AquaCrop-OSPy parameterization; zero copied params |

## 6. Database / Firestore Schema Note

Existing `firestore.rules` already covers `/farmers/{userId}/{allChildren=**}`. `firebase-blueprint.json` has been extended with the optional `ScienceSimulationSummary` entity and path `/farmers/{userId}/science_simulations/{resultId}` for storing verified run metadata per farmer (result ID, crop/cultivar, district, soil profile, planting date, yield, biomass, HI, WP, validation status, weather/soil data quality, model version, and parameter version).

## 7. Render Deployment Configuration

`render.yaml` defines the Python web service:

- **Service name:** `krishiguide-scientific-engine`
- **Runtime:** Python `3.11.9`
- **Build command:** `pip install --upgrade pip && pip install -r requirements.txt`
- **Start command:** `uvicorn scientific_engine.main:app --host 0.0.0.0 --port $PORT`
- **Health check:** `/health`

### Deployment Steps
1. Push this repository to GitHub.
2. Create a Render Blueprint (or Web Service) pointing at `render.yaml`.
3. Set `ALLOWED_ORIGINS` on Render to your deployed frontend origin.
4. Once Render is healthy (`GET /health`), copy its `https://...onrender.com` URL into `SCIENTIFIC_ENGINE_URL` on Vercel (or your Node host).

## 8. Calibration & Validation Framework

`scientific_engine/calibration/runner.py` and `scientific_engine/validation/metrics.py` implement:

- **Leakage-free split:** `split_trials` enforces separate calibration and independent validation datasets.
- **Evaluation metrics:** `RMSE`, `MAE`, `R²`, `NRMSE (%)`, and `PBIAS (%)`.
- **Acceptance thresholds (`VALIDATION_ACCEPTANCE`):** Minimum 5 independent held-out field trials, `NRMSE <= 20%`, `R² >= 0.60`, and `|PBIAS| <= 15%`.

No cultivar or district may be promoted from `unvalidated_default_fao` until real multi-season BRRI/BARI/SRDI trial records pass these thresholds.

## 9. Testing Strategy

Automated tests live in `tests/test_scientific_engine.py`, covering:

- FAO-56 Penman-Monteith Eq. 6 ETo, Eq. 47 wind adjustment, and Hargreaves-Samani fallback labeling.
- Exact validation metrics (`RMSE`, `MAE`, `R²`, `NRMSE`, `PBIAS`).
- Crop registry compatibility and strict rejection of unsupported crops (`422`).
- Calibration/validation split leakage guard.
- FastAPI endpoint contracts via `TestClient`.
- Real `AquaCropModel` `PaddyRice` smoke test (automatically skipped if `aquacrop` is not installed in the current environment).

Run on Render or a local Python 3.11 venv after `pip install -r requirements.txt`:

```bash
pytest tests/test_scientific_engine.py -v
```

## 10. Scientific Data Sources & Parameter Provenance

- **Crop Simulation Engine:** FAO AquaCrop / AquaCrop-OSPy (`aquacrop>=2.2.0`) — Raes, Steduto, Hsiao, & Fereres (FAO Irrigation and Drainage Paper No. 66).
- **Reference Evapotranspiration:** Allen et al. (1998), FAO Irrigation and Drainage Paper No. 56 (Penman-Monteith Eq. 6, wind profile Eq. 47; Hargreaves-Samani fallback explicitly labeled when inputs are missing).
- **Weather Data:** NASA POWER Agroclimatology Daily API (`T2M_MIN`, `T2M_MAX`, `PRECTOTCORR`, `ALLSKY_SFC_SW_DWN`, `RH2M`, `WS2M`, missing value `-999` handled explicitly). BMD station integration slot is defined and explicitly marked `not_configured` until licensed station feeds are supplied.
- **Soil Hydraulic Profiles:** SRDI (Bangladesh Soil Resource Development Institute) texture categories mapped to FAO reference hydraulic properties (`is_lab_measured=False`, `data_quality=MODERATE`). Replace with lab-measured site horizons before claiming field-level accuracy.
- **Cultivar Lists:** BRRI rice cultivar metadata (`brri_dhan28`, `brri_dhan29`, `brri_dhan49`, `brri_dhan87`, `brri_dhan89`, `bangabandhu_dhan100`). All currently use FAO default `PaddyRice` parameters labeled `unvalidated_default_fao`.

### Known Environment Note

In the AI Studio preview container, Python `3.11.2` is present without `pip`, `pytest`, `fastapi`, or `aquacrop`. Therefore live `AquaCropModel` simulations run once `scientific_engine/` is deployed to Render and `SCIENTIFIC_ENGINE_URL` is configured.
