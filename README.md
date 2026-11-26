# AirNest — GenAI Clean-Air Companion for Winter Smog

AirNest helps families and communities handle severe winter smog and urban air pollution by turning local air quality, weather, and household context into clear daily actions with transparent cause-and-effect impact.

## Features

- **Today (Smog Pulse):**
  - City/area selector with 24 winter city presets plus custom manual entry, AQI dial (`0–500`), US-EPA PM2.5 estimate, and cigarette-equivalent exposure (`PM2.5 ÷ 22`).
  - Live local weather context (temperature, humidity, wind speed, and winter inversion commentary) fetched via Open-Meteo with optional GPS lookup.
  - Personal AQI alert threshold banner, AQI trend indicator against your saved baseline or latest check-in, and a 7-day `TrendChart` SVG sparkline from your health log.
  - 24-hour winter inversion bar chart showing the cleanest midday outing window (`12:00–16:00`) vs. dawn/evening peaks, plus a personalized daily plan covering Morning, Commute, Kitchen, Windows, Evening, and Family Safety.
- **Home (Indoor Air & Sustainable Swaps):**
  - Five low-cost-first indoor air hacks (sealing drafts, DIY MERV-13 box-fan purifier, wet mopping, cooking exhaust, and one clean-air room).
  - Interactive CADR purifier sizing helper targeting 4 air changes per hour (`4 ACH`) in feet or meters.
  - Six sustainable winter swaps with direct PM2.5 and CO₂ impact explanations.
- **Impact (Simulator):**
  - Toggleable clean-air actions using **compounding reductions** (`baseline × ∏(1 − rᵢ)`) rather than simple addition, showing before/after exposure (`µg/m³`), cigarette equivalents, daily `CO₂` avoided, and transparent estimation notes.
- **Ask AI (Gemini Assistant):**
  - Conversational clean-air advisor backed by Gemini (`gemini-4-hydrogen` with automatic retry and `gemini-3.1-flash-lite` fallback) on the Express backend (`/api/ask`).
  - Automatically includes your city, AQI, home type, commute, and household profile, with quick questions and replies in **English, Hindi, Telugu, Tamil, Bengali, and Marathi**.
- **Community:**
  - Neighborhood clean-air pledges synced with the Impact simulator, session-wide pledge and `CO₂` counters, neighbor pledge logging, and neighborhood drive playbooks.
- **Report (Health Log & Advisories):**
  - Local `localStorage` daily check-in (date, AQI, symptom severity, mask usage, notes) with weekly averages comparing high-AQI days vs. cleaner days.
  - Ready-to-copy advisory generator tailored for Schools, Workplaces, and Apartment Societies.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide icons (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`)
- **PWA & Offline:** `vite-plugin-pwa` Web App Manifest, Workbox service worker precaching, in-app install button (Chromium + iOS Safari guide), and offline status indicator
- **Backend:** Express (`server.ts`) with Vite dev middleware and `@google/genai`
- **Weather:** Open-Meteo Forecast & Geocoding APIs (no API key required)
- **Persistence:** Browser `localStorage` for user profile, baseline AQI, theme (`light` / `dark`), and health check-ins

## Environment Setup

Copy `.env.example` or configure the following environment variable in **Settings > Secrets** (or `.env` for local development):

```env
GEMINI_API_KEY="your_gemini_api_key"
```

No other API keys are required. All rule-based calculations, plans, weather lookups, simulator math, and local health reports run without an AI key; `GEMINI_API_KEY` is only needed for the **Ask AI** tab.

## Scripts

```bash
npm install        # Install dependencies
npm run dev        # Start Express + Vite dev server on port 3000
npm run lint       # Run TypeScript type checking (tsc --noEmit)
npm run build      # Build production frontend assets to dist/
npm start          # Run production server (node server.ts)
```

## Limitations & Disclaimer

- AQI values are entered manually or selected from city presets; live CPCB/OpenAQ station feeds are a future integration.
- The 24-hour chart reflects a typical winter thermal inversion profile rather than a live hourly forecast.
- Community pledge totals are tracked per browser session.
- **Disclaimer:** Impact figures are educational estimates, not medical advice. For health concerns, consult a doctor.
