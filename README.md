# LookUp Weather

A current-day weather dashboard built for daily commute and outfit planning, featuring live hourly trends, commute outlook, outfit guidance, city search with autocomplete, geolocation, and °C / °F unit switching.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, TypeScript, Lucide icons
- **Backend / Serverless:** Express (`server.ts` for local/full-stack) and Vercel Serverless Functions (`api/weather.ts`, `api/locations.ts`)
- **Weather Provider:** [WeatherAPI](https://www.weatherapi.com/) (accessed strictly server-side)

## Environment Variables

Copy `.env.example` to `.env` and fill in your server-side API key:

```bash
cp .env.example .env
```

- `WEATHERAPI_KEY` (or `WEATHER_API_KEY`): Server-side API key used by `/api/weather` and `/api/locations`. Never prefix with `VITE_`.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Build for production:

```bash
npm run build
```

## Deployment (Vercel)

1. Import this repository in Vercel.
2. Add `WEATHER_API_KEY` (or `WEATHERAPI_KEY`) under **Settings → Environment Variables**.
3. Deploy — `vercel.json` builds the Vite frontend to `dist/` and deploys `/api/*` as serverless functions.
