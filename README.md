<div align="center">

<img src="public/logo.png" alt="Krishi Guide logo" width="120" />

# Krishi Guide · কৃষি গাইড

**NASA Earth observation and local agronomic science, turned into farm decisions for Bangladesh's smallholder farmers**

[![React 19](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![License](https://img.shields.io/badge/License-Apache_2.0-10B981?style=flat-square)](LICENSE)

[**Live Demo**](https://t3-nine-alpha.vercel.app/)

</div>

---

## 🎯 The Problem

Many farmers in Bangladesh still plan around traditional seasonal calendars, while monsoon onset, dry spells and heat are becoming harder to predict. A mistimed transplanting date, too much urea or a disease spotted late can cost a whole season.

**Krishi Guide** is a mobile-first, bilingual (বাংলা / English) web app that brings satellite data, national fertilizer guidance and AI assistance together for all **64 districts**. It was built by **Team Scarlet** for the NASA International Space Apps Challenge 2026 (*NASA Farm Navigators*).

## ✨ Features

| Feature | What the farmer gets |
| :--- | :--- |
| 📅 **Planting Window Advisory** | Aman, Boro and Aus rice window guidance by district zone (currently illustrative estimates) |
| 🛰️ **NASA Earth Data Hub** | District risk and crop suggestion, vegetation health (NDVI), surface temperature, 7-day rainfall |
| 🌦️ **Weather Forecast** | 7-day district outlook with spraying and irrigation advice |
| 🧪 **Soil & Fertilizer Calculator** | AEZ soil profile and BARC-based doses in kg/bigha and kg/ha |
| 🔬 **Leaf Disease Scanner** | Photo-based disease detection with chemical, organic and preventive advice |
| 🤖 **AI Agronomist Chat** | Questions and answers in Bengali or English |
| 🧰 **Farmer Hub** | Crop guides, soil guide, reference market prices, yield planner, supplies and profit/loss tracking |

## 🛰️ Data Sources

| Source | Product | Used for |
| :--- | :--- | :--- |
| **NASA POWER** | Daily agroclimatology | Risk and best-crop model |
| **NASA MODIS Terra** (ORNL DAAC) | MOD13Q1 (250 m NDVI), MOD11A2 (1 km day LST) | Vegetation health and surface temperature |
| **NASA GPM IMERG V07** (SERVIR ClimateSERV) | Early daily precipitation, 0.1° | 7-day accumulated rainfall |
| **MET Norway, Open-Meteo, NASA POWER** | Forecast and observations | Weather view |
| **BARC / BRRI** | Fertilizer Recommendation Guide, rice cultivation guidance | Fertilizer doses, varieties, crop management |

### What is live and what is not

| Data | Status |
| :--- | :--- |
| Risk and best crop | Model API, with a fixed regional estimate if unreachable |
| NDVI, surface temperature, rainfall | Live NASA requests, with a labelled regional fallback |
| Weather | Live providers |
| Planting windows | Illustrative estimates set by zone, **not** computed from NASA records |
| Market prices | Static sample values |

## 🔬 How Disease Detection Works

A router sends each image to a crop-specific model, with backup models if the first one fails. Models are hosted on **Hugging Face** and **Render**.

| Crop | Models |
| :--- | :--- |
| General | YOLOv8 (29 classes) |
| Rice | YOLOv8, CNN |
| Tomato | YOLO-family detectors |
| Potato, Corn, Banana, Chili, Mango | Dedicated models |
| Mustard, Wheat | YOLO with Grad-CAM |
| Brinjal, Cucumber | Including custom-hosted models |

If no model returns a result, the API responds with an error.

> ⚠️ AI results are advisory. Confirm serious disease, and any pesticide dose, with a local agriculture officer before spraying.

## 🏗️ Architecture

```mermaid
flowchart LR
    U([Farmer]) --> SPA[React 19 SPA]
    SPA --> API[API layer<br/>Vercel Functions / Express]
    SPA -. browser fallback .-> NASA
    SPA --> FB[(Firebase Auth<br/>and Firestore)]
    API --> NASA[NASA MODIS and IMERG]
    API --> ML[Risk model<br/>NASA POWER]
    API --> WX[Weather providers]
    API --> VIS[Disease models<br/>Hugging Face and Render]
    API --> LLM[Google Gemini<br/>chat]
```

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS 4, Motion, Lucide
- **Maps:** Leaflet, Google Maps (optional)
- **Backend:** Express (local), Vercel Serverless Functions (production)
- **AI:** Google Gemini (chat), Hugging Face and Render (vision)
- **Data and Auth:** Firebase Authentication, Cloud Firestore

## 🚀 Quick Start

**Requirements:** Node.js 20 or newer, and npm or Bun.

```bash
git clone https://github.com/saif76r/t3.git
cd t3
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:3000>.

### Environment Variables

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | For live AI chat | Without it, chat gives basic built-in advice |
| `HF_TOKEN` / `HUGGINGFACE_API_KEY` | Optional | Hugging Face inference backup |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | Google Maps view |
| `VITE_FIREBASE_*` | Optional | Use your own Firebase project |

Never commit your `.env` file. If you use your own Firebase project, deploy [`firestore.rules`](firestore.rules) to it.

### Scripts

```bash
npm run dev     # development server
npm run lint    # type check
npm run build   # production build
npm start       # run the production build
```

### Deploy to Vercel

1. Import the repository into Vercel.
2. Add the environment variables you need.
3. Deploy. [`vercel.json`](vercel.json) handles API and SPA routing.

## 🔌 API Reference

| Method | Route | Description |
| :--- | :--- | :--- |
| GET | `/api/health` | Health check |
| POST | `/api/predict` | District risk and best crop |
| GET, POST | `/api/nasa/modis` | NDVI and land surface temperature |
| GET, POST | `/api/nasa/imerg` | Satellite rainfall |
| GET, POST | `/api/weather` | District weather forecast |
| POST | `/api/ai/diagnose-leaf` | Crop disease detection |
| POST | `/api/gemini/chat` | Bilingual agronomy chat |

Example:

```bash
curl -X POST http://localhost:3000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"district": "Dhaka"}'
```

## 📁 Project Structure

```text
├── api/              # Vercel serverless functions
├── src/
│   ├── components/   # UI screens and widgets
│   ├── services/     # MODIS, IMERG, weather, disease model router
│   ├── data/         # BARC/BRRI, district and crop datasets
│   ├── utils/        # Agronomic engine and NASA browser client
│   └── lib/          # Firebase and Firestore helpers
├── public/           # Images, icons, Rongu mascot guide
├── docs/             # Software Requirements Specification
└── server.ts         # Express + Vite server
```

## 👥 Team

**Team Scarlet**, NASA International Space Apps Challenge 2026.

## 📜 License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.

NASA data is used from public services. This project is not endorsed by NASA.
