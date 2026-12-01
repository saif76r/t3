<div align="center">

# 🌾 Smart Aero Field (স্মার্ট অ্যারো ফিল্ড)
### Turning NASA Earth Observation & Local Agronomic Science into Action for Smallholder Farmers

[![NASA Space Apps Challenge 2026](https://img.shields.io/badge/NASA_Space_Apps-2026-0B3D91?style=for-the-badge&logo=nasa&logoColor=white)](https://www.spaceappschallenge.org/)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Gemini API](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-10B981?style=for-the-badge)](LICENSE)

**Live Demo:** [smart-aero-field.vercel.app](https://smart-aero-field.vercel.app) &nbsp;•&nbsp; **Coverage:** All 64 Districts of Bangladesh &nbsp;•&nbsp; **Languages:** বাংলা (Bengali) & English

</div>

---

## 🎯 The Problem & Our Mission

Over **16.5 million smallholder farming households** in Bangladesh rely on decades-old seasonal sowing calendars that no longer match today's shifting monsoon onset, erratic dry spells, and rising surface heat. A mistimed transplanting date, an excess dose of Urea, or a missed fungal leaf blast symptom can wipe out an entire season's harvest.

**Smart Aero Field** is a mobile-first, bilingual (**বাংলা / English**) agricultural intelligence platform built by **Team Scarlet** for the **NASA International Space Apps Challenge 2026**. It fuses **live NASA satellite telemetry**, **25-year agro-climatological onset modeling**, **BARC/BRRI national agronomic standards**, and **multimodal AI pathology** into one accessible web app designed for real farmers on low-bandwidth smartphones.

---

## 🛰️ NASA Earth Science Data — Live & Verifiable Integration

Every satellite metric displayed in **Smart Aero Field** is traceable to real NASA data services, with self-contained serverless endpoints and a direct browser-side CORS fallback to guarantee high availability:

| Dataset / Platform | Product & Resolution | How It Is Used in Smart Aero Field | Endpoint / Module |
| :--- | :--- | :--- | :--- |
| **NASA POWER** *(MERRA-2 / GEOS-FP)* | Agroclimatology Daily (T2M, Precipitation, Soil Wetness, Solar) | Powers our custom ML crop & risk inference service (`POST /api/predict` → Render ML API) with Day-of-Year (DOY) climatological baseline alignment across all **64 districts**, plus 25-year onset & GDD advisory modeling. | `/api/predict` |
| **NASA MODIS Terra** *(ORNL DAAC REST API)* | **MOD13Q1** (250m 16-Day NDVI) & **MOD11A2** (1km 8-Day Day LST) | Fetches live district-level NDVI vegetation health and Land Surface Temperature (°C) with pixel QC filtering, MODIS sinusoidal tile tracking (e.g., `h26v06`), and 1-hour caching. | `/api/nasa/modis` + Direct CORS fallback |
| **NASA GPM IMERG V07** *(NASA-USAID SERVIR ClimateSERV)* | **NASA-IMERG-V07-Early 1 Day** (0.1° Daily, `datatype=227`) | Submits live polygon bounding-box requests per district to compute **7-day accumulated rainfall (mm)** and daily satellite precipitation series. | `/api/nasa/imerg` + Direct CORS fallback |

---

## 🌾 Grounded in Bangladesh National Agronomic Standards (BARC & BRRI)

Satellite pixels alone do not tell a farmer how many kilograms of fertilizer to buy per bigha. We bridged NASA telemetry with official national agricultural protocols:

- **BARC Fertilizer Recommendation Guide (FRG):** Mapped all **64 districts** of Bangladesh to **15 BARC Agro-Ecological Zones (AEZs)** (`AEZ-1` through `AEZ-29`). Dynamically computes AEZ soil fertility adjustments and exact crop-specific doses (**kg/bigha** and **kg/ha**) for **Urea, TSP, MoP, Gypsum, Zinc Sulfate, and Boron** across **6 major crops** (*T. Aman Rice, Boro Rice, Wheat, Potato, Hybrid Maize, Mustard*).
- **BRRI *Adhunik Dhaner Chash* Protocols:** Delivers zone-adapted cultivation standards for **Barind drought-prone**, **Coastal saline/tidal**, **Haor/flash-flood**, and **Cold-tolerant Boro** belts—covering recommended BRRI varieties (e.g., *BRRI dhan51/52, 71, 75, 87, 89, 92, Bangabandhu dhan100*), optimal seedling age, hill spacing, split Urea timing, and **AWD (Alternate Wetting & Drying)** irrigation guidance saving 25–30% water.

---

## ✨ Core Features

### 1. 📅 Climate-Adaptive Planting Window Advisory *(2001–2026 Shift Proof)*
- Compares historical (**2001–2005**) vs. recent (**2021–2025**) frequency distributions of **usable rainfall onset** (`50 mm` soil recharge threshold) and **Cumulative Growing Degree Days (GDD Base 10°C)**.
- Covers **Transplanted Aman**, **Boro**, and **Aus** rice across all 64 districts.
- Replaces outdated traditional schedules with revised climate-adjusted transplanting windows and ends on a clear, plain-language **Farmer Decision Verdict** in Bengali and English.

### 2. 🛰️ NASA Earth Data Hub *(4 Interactive Telemetry Views)*
- **Risk & Crop:** District-level NASA POWER ML risk confidence, best-suited seasonal crop recommendation, and 7-day rainfall/temperature anomaly.
- **Land Condition:** Live **MODIS NDVI** vegetation health index, **MODIS LST** surface temperature, **GPM IMERG** 7-day satellite rainfall, and soil moisture telemetry.
- **Weather Forecast:** Dynamic 7-day district weather outlook with agricultural spray/irrigation advisories.
- **Soil & BARC Calculator:** AEZ soil fertility profile (organic matter, sulfur, zinc, pH) + interactive **BARC FRG Fertilizer Dose Calculator** (`kg/bigha` & `kg/ha`) by farm area.

### 3. 🔬 AI Leaf & Crop Disease Scanner
- Capture a photo with the mobile camera or upload a specimen image (`Leaf`, `Fruit`, `Stem`, `Panicle`).
- **Gemini Multimodal Pathology (`gemini-2.5-flash` with failover chain)** diagnoses disease, severity, and visible symptoms in structured bilingual JSON, optionally cross-validated with **Hugging Face (`dima806/crop_leaf_diseases_detection`)** in Express mode.
- Generates actionable **Chemical** (active ingredients + g/L or ml/L water dosage), **Organic** (Neem extract, *Trichoderma*, wood ash), and **Preventive** action plans.

### 4. 🤖 24/7 Bilingual AI Agronomist Chatbot
- Native **Bengali & English** conversational agronomy assistant powered by **Google Gemini** (`gemini-2.5-flash` → `gemini-2.0-flash` → `gemini-1.5-flash` failover) with Firebase Firestore chat history persistence and resilient agronomic fallback when offline or unconfigured.

### 5. 🧰 Complete Smallholder Farmer Hub
- **Crop Encyclopedia:** Detailed cultivation guides for major Bangladesh crops.
- **Soil Test & Health:** Interactive pH, texture, and NPK deficiency analyzer.
- **Daily Market Prices:** District wholesale crop rates in **BDT (৳)**.
- **Yield Max Wizard:** 5-step harvest optimization and risk reduction planner.
- **Supplies & Profit/Loss Ledger:** Track seed, fertilizer, labor, and harvest revenue synced per farmer account via **Firebase Auth & Firestore**.
- **Daily Agronomic Alerts & Bilingual Switcher:** Real-time daily district weather/disease notifications and instant **বাংলা ↔ English** toggle.

---

## 🏗️ System Architecture

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                    Smart Aero Field SPA (React 19 + Vite)                 │
│   Planting Advisory • NASA Earth Data • Leaf Scanner • AI Chat • Hub      │
└───────────────┬───────────────────────────────────────────┬───────────────┘
                │                                           │
                ▼                                           ▼
┌───────────────────────────────┐           ┌───────────────────────────────┐
│   Backend API Layer           │           │   Direct CORS Resilience      │
│   • Express (server.ts) dev   │           │   (nasaDirectClient.ts)       │
│   • Vercel Serverless (/api)  │           │   Browser fallback if cold-   │
└───────┬───────────────┬───────┘           │   start/timeout occurs        │
        │               │                   └───────────────┬───────────────┘
        ▼               ▼                                   ▼
┌──────────────┐ ┌──────────────────┐       ┌───────────────────────────────┐
│ Google Gemini│ │ Render ML Engine │       │ Live NASA Earth Endpoints     │
│ 2.5 Flash    │ │ NASA POWER Daily │       │ • ORNL DAAC MODIS REST API    │
│ + HF Vision  │ │ (64 Districts)   │       │   (MOD13Q1 NDVI & MOD11A2 LST)│
└──────────────┘ └──────────────────┘       │ • SERVIR ClimateSERV REST API │
                                            │   (GPM IMERG V07 Early Daily) │
                                            └───────────────────────────────┘
                │
                ▼
┌───────────────────────────────┐
│ Firebase Auth & Firestore DB  │
│ Profiles, Ledger, Chat History│
└───────────────────────────────┘
```

---

## 🔌 API Reference

All `/api/*` handlers are mirrored in both `server.ts` (for local/Node hosting) and self-contained `/api/*.ts` serverless functions (for zero-config Vercel deployment):

| Method & Route | Purpose | Data Source |
| :--- | :--- | :--- |
| `GET /api/health` | Service health check | Internal |
| `POST /api/predict` | District agro-risk & best crop ML inference | Render ML Service (`NASA POWER` DOY baseline) + BARC fallback |
| `GET/POST /api/nasa/modis?district=...` | Live 250m NDVI (`MOD13Q1`) & 1km Day LST (`MOD11A2`) | NASA ORNL DAAC MODIS REST API |
| `GET/POST /api/nasa/imerg?district=...` | Live 7-day satellite precipitation & daily series | NASA-USAID SERVIR ClimateSERV (`IMERG V07`) |
| `POST /api/ai/diagnose-leaf` | Multimodal leaf/fruit disease diagnosis + bilingual Rx | Google Gemini (`gemini-2.5-flash`) + botanical fallback |
| `POST /api/gemini/chat` | Conversational bilingual agricultural advisor | Google Gemini (`gemini-2.5-flash`) + agronomic fallback |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Lucide Icons, Motion
- **Backend / Serverless:** Node.js, Express (`tsx server.ts`), Vercel Serverless Functions (`/api/*`)
- **AI & Vision:** `@google/genai` (Gemini 2.5 / 2.0 / 1.5 Flash), Hugging Face Inference (`dima806/crop_leaf_diseases_detection` optional ensemble)
- **Earth Observation:** NASA POWER Climatology, NASA ORNL DAAC MODIS (`MOD13Q1`, `MOD11A2`), NASA SERVIR ClimateSERV (`GPM IMERG V07`)
- **Database & Auth:** Firebase Authentication & Cloud Firestore (`firebase-blueprint.json`, `firestore.rules`)

---

## 📁 Project Structure

```text
smart-aero-field/
├── api/                        # Self-contained Vercel serverless functions
│   ├── ai/diagnose-leaf.ts     # Multimodal plant pathology endpoint
│   ├── gemini/chat.ts          # Bilingual AI agronomist endpoint
│   ├── nasa/modis.ts           # Live NASA ORNL DAAC MODIS endpoint
│   ├── nasa/imerg.ts           # Live NASA GPM IMERG V07 endpoint
│   ├── predict.ts              # NASA POWER ML inference proxy
│   └── health.ts               # Health check endpoint
├── src/
│   ├── components/             # UI modules (NasaEarthView, PlantingWindowAdvisory,
│   │                           # LeafDiseaseScanner, GeminiChatbotDrawer, HubView, etc.)
│   ├── data/                   # BARC 15-AEZ & BRRI datasets, 64-district coordinates,
│   │                           # 25-year onset modeling, crop & market data
│   ├── services/               # Server-side MODIS & IMERG telemetry services
│   ├── utils/                  # Direct browser NASA CORS client & agronomic engine
│   └── lib/                    # Firebase SDK & Firestore persistence helpers
├── server.ts                   # Full-stack Express + Vite dev/production server
├── firebase-blueprint.json     # Firestore entity schemas
├── firestore.rules             # Firestore security rules
├── vercel.json                 # Vercel SPA + /api routing config
└── package.json                # Build, lint, and runtime scripts
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `>= 20`
- **npm** or **bun**
- A **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/) *(optional for fallback mode, recommended for live AI diagnosis & chat)*

### 1. Clone & Install Dependencies
```bash
git clone <your-repository-url>
cd smart-aero-field
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your keys:
```env
GEMINI_API_KEY=your_google_gemini_api_key
# Optional: enables Hugging Face leaf-vision cross-validation in server.ts
HF_TOKEN=
HUGGINGFACE_API_KEY=
```

### 3. Run Locally (Full-Stack Dev Server on Port 3000)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Type-Check & Production Build
```bash
npm run lint     # Runs tsc --noEmit
npm run build    # Builds Vite frontend + esbuild server bundle
npm start        # Starts production server (node dist/server.cjs)
```

### 5. Deploy to Vercel
1. Push this repository to GitHub and import it into **Vercel**.
2. Set `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
3. Deploy—`vercel.json` automatically routes `/api/*` to the self-contained serverless functions and rewrites SPA routes to `index.html`.

---

## 👥 Team Scarlet

Built with dedication for smallholder farmers and the **NASA International Space Apps Challenge 2026** by **Team Scarlet**.

---

## 📜 License

Licensed under the **Apache License, Version 2.0**. See [LICENSE](LICENSE) and [NOTICE](NOTICE) for full details.

Copyright © 2026 **Team Scarlet (NASA Space Apps Challenge)**.
