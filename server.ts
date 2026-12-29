import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type {
  ApiErrorPayload,
  DaypartSummary,
  HourlySlot,
  LocationSuggestion,
  WeatherCategory,
  WeatherResponse,
} from './src/types/weather.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WEATHER_API_BASE = 'https://api.weatherapi.com/v1';
const UPSTREAM_TIMEOUT_MS = 8000;
const WEATHER_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const weatherCache = new Map<string, CacheEntry<WeatherResponse>>();
const searchCache = new Map<string, CacheEntry<LocationSuggestion[]>>();

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 60;

function setBoundedCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, { expiresAt: Date.now() + ttlMs, data: value });
}

function getValidCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return entry.data;
}

function sanitizeQuery(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 100) return null;

  // Accept strict lat,lon coordinates
  const coordMatch = trimmed.match(/^(-?\d{1,3}(?:\.\d{1,6})?)\s*,\s*(-?\d{1,3}(?:\.\d{1,6})?)$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return `${lat.toFixed(4)},${lon.toFixed(4)}`;
  }

  // Accept safe city/region/postal names only
  if (!/^[\p{L}\p{N}\s,.'\-()]+$/u.test(trimmed)) return null;
  return trimmed;
}

function mapConditionCategory(code: number, text: string): WeatherCategory {
  const lower = text.toLowerCase();
  if (code === 1000) return 'clear';
  if (code === 1003) return 'partly_cloudy';
  if ([1006, 1009].includes(code)) return 'cloudy';
  if (
    [1030, 1036, 1135, 1147].includes(code) ||
    lower.includes('mist') ||
    lower.includes('fog') ||
    lower.includes('haze') ||
    lower.includes('smoke') ||
    lower.includes('smoky') ||
    lower.includes('dust') ||
    lower.includes('sand')
  ) {
    return 'fog';
  }
  if ([1087, 1273, 1276, 1279, 1282].includes(code) || lower.includes('thunder')) return 'storm';
  if (
    [1066, 1069, 1072, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222, 1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264].includes(code) ||
    lower.includes('snow') ||
    lower.includes('sleet') ||
    lower.includes('blizzard') ||
    lower.includes('ice')
  ) {
    return 'snow';
  }
  if (
    lower.includes('rain') ||
    lower.includes('drizzle') ||
    lower.includes('shower') ||
    [1063, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1240, 1243, 1246].includes(code)
  ) {
    return 'rain';
  }
  return 'cloudy';
}

function formatHourLabel(hour24: number): string {
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

function formatLocalTime(localtime: string): { timeFormatted: string; dateFormatted: string; hour24: number } {
  const parts = localtime.split(' ');
  const datePart = parts[0] || '';
  const timePart = parts[1] || '12:00';
  const [hourStr, minuteStr] = timePart.split(':');
  const hour24 = Number(hourStr) || 0;
  const minute = String(minuteStr || '00').padStart(2, '0');
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const timeFormatted = `${String(hour12).padStart(2, '0')}:${minute} ${suffix}`;

  let dateFormatted = datePart;
  const dateMatch = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateMatch) {
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]) - 1;
    const day = Number(dateMatch[3]);
    const dt = new Date(Date.UTC(year, month, day));
    dateFormatted = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(dt);
  }

  return { timeFormatted, dateFormatted, hour24 };
}

function formatLocationLabel(name: string, region: string, country: string): string {
  const rawName = name.trim();
  const cleanName = rawName.toLowerCase() === 'bangalore' ? 'Bengaluru' : rawName;
  const cleanRegion = region.trim();
  const cleanCountry = country.trim();

  if (cleanCountry === 'India' && cleanRegion && cleanRegion.toLowerCase() !== cleanName.toLowerCase()) {
    return `${cleanName}, ${cleanRegion}`;
  }
  if (cleanCountry === 'United States of America' && cleanRegion) {
    return `${cleanName}, ${cleanRegion}`;
  }
  if (cleanCountry && cleanCountry.toLowerCase() !== cleanName.toLowerCase()) {
    const shortCountry =
      cleanCountry === 'United Kingdom'
        ? 'UK'
        : cleanCountry === 'United States of America'
          ? 'USA'
          : cleanCountry;
    return `${cleanName}, ${shortCountry}`;
  }
  return cleanName;
}

interface RawWeatherApiForecast {
  location: {
    name: string;
    region: string;
    country: string;
    localtime: string;
    localtime_epoch: number;
    tz_id: string;
  };
  current: {
    last_updated: string;
    temp_c: number;
    temp_f: number;
    feelslike_c: number;
    feelslike_f: number;
    is_day: number;
    condition: { text: string; code: number };
    wind_kph: number;
    wind_mph: number;
    wind_dir: string;
    gust_kph: number;
    gust_mph: number;
    humidity: number;
    vis_km: number;
    vis_miles: number;
    uv: number;
    precip_mm: number;
    cloud: number;
  };
  forecast: {
    forecastday: Array<{
      date: string;
      day: {
        maxtemp_c: number;
        maxtemp_f: number;
        mintemp_c: number;
        mintemp_f: number;
        avgtemp_c: number;
        avgtemp_f: number;
        daily_chance_of_rain: number;
        totalprecip_mm: number;
        maxwind_kph: number;
        maxwind_mph: number;
        uv: number;
        condition: { text: string; code: number };
      };
      astro: {
        sunrise: string;
        sunset: string;
      };
      hour: Array<{
        time: string;
        time_epoch: number;
        temp_c: number;
        temp_f: number;
        feelslike_c: number;
        feelslike_f: number;
        condition: { text: string; code: number };
        chance_of_rain: number;
        precip_mm: number;
        wind_kph: number;
        wind_mph: number;
        wind_dir: string;
        humidity: number;
        uv: number;
        vis_km: number;
        vis_miles: number;
        is_day: number;
      }>;
    }>;
  };
}

interface RawWeatherApiSearchItem {
  id?: number;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
}

function pickRepresentativeDaypart(
  allHours: HourlySlot[],
  id: DaypartSummary['id'],
  label: string,
  timeRange: string,
  targetHour: number,
  windowStart: number,
  windowEnd: number
): DaypartSummary {
  const windowHours = allHours.filter((h) => h.hour24 >= windowStart && h.hour24 <= windowEnd);
  const representative =
    allHours.find((h) => h.hour24 === targetHour) || windowHours[0] || allHours[0];
  const peakRain = windowHours.reduce((max, h) => Math.max(max, h.chanceOfRain), 0);
  const maxWindKph = windowHours.reduce((max, h) => Math.max(max, h.windKph), 0);
  const maxWindMph = windowHours.reduce((max, h) => Math.max(max, h.windMph), 0);

  return {
    id,
    label,
    timeRange,
    tempC: representative ? Math.round(representative.tempC) : 0,
    tempF: representative ? Math.round(representative.tempF) : 32,
    conditionText: representative ? representative.conditionText : 'Clear',
    category: representative ? representative.category : 'clear',
    chanceOfRain: Math.round(peakRain),
    windKph: Math.round(maxWindKph),
    windMph: Math.round(maxWindMph),
    isDay: representative ? representative.isDay : id !== 'evening',
  };
}

function buildSelectedSixHours(allHours: HourlySlot[]): HourlySlot[] {
  const preferredHours = [7, 9, 12, 15, 18, 21];
  const picked: HourlySlot[] = [];
  for (const hr of preferredHours) {
    const match = allHours.find((h) => h.hour24 === hr);
    if (match) picked.push(match);
  }
  return picked.length === 6 ? picked : allHours.slice(0, 6);
}

function transformForecast(raw: RawWeatherApiForecast, cached: boolean): WeatherResponse {
  const dayData = raw.forecast.forecastday[0];
  const { timeFormatted, dateFormatted, hour24 } = formatLocalTime(raw.location.localtime);

  const allHours: HourlySlot[] = dayData.hour.map((h) => {
    const hr = Number(h.time.split(' ')[1]?.split(':')[0] ?? '0');
    return {
      timeEpoch: h.time_epoch,
      timeLabel: formatHourLabel(hr),
      hour24: hr,
      tempC: Math.round(h.temp_c),
      tempF: Math.round(h.temp_f),
      feelsLikeC: Math.round(h.feelslike_c),
      feelsLikeF: Math.round(h.feelslike_f),
      conditionText: h.condition.text,
      conditionCode: h.condition.code,
      category: mapConditionCategory(h.condition.code, h.condition.text),
      chanceOfRain: Math.round(Number(h.chance_of_rain) || 0),
      precipMm: Number((Number(h.precip_mm) || 0).toFixed(1)),
      windKph: Math.round(h.wind_kph),
      windMph: Math.round(h.wind_mph),
      windDir: h.wind_dir,
      humidity: Math.round(h.humidity),
      uv: Math.round(h.uv),
      visKm: Math.round(h.vis_km),
      visMiles: Math.round(h.vis_miles),
      isDay: h.is_day === 1,
    };
  });

  const hourly = buildSelectedSixHours(allHours);
  const dayparts: DaypartSummary[] = [
    pickRepresentativeDaypart(allHours, 'morning', 'Morning', '7–10 AM', 8, 7, 10),
    pickRepresentativeDaypart(allHours, 'afternoon', 'Afternoon', '12–4 PM', 14, 12, 16),
    pickRepresentativeDaypart(allHours, 'evening', 'Evening', '5–9 PM', 19, 17, 21),
  ];

  const rawUpdatedTime = raw.current.last_updated.split(' ')[1] || timeFormatted;
  const lastUpdatedTime = formatLocalTime(`${dayData.date} ${rawUpdatedTime}`).timeFormatted;
  const normalizedName = raw.location.name.toLowerCase() === 'bangalore' ? 'Bengaluru' : raw.location.name;

  return {
    location: {
      name: normalizedName,
      region: raw.location.region,
      country: raw.location.country,
      label: formatLocationLabel(normalizedName, raw.location.region, raw.location.country),
      localtime: raw.location.localtime,
      localtimeEpoch: raw.location.localtime_epoch,
      timeFormatted,
      dateFormatted,
      hour24,
      tzId: raw.location.tz_id,
    },
    current: {
      lastUpdated: lastUpdatedTime,
      tempC: Math.round(raw.current.temp_c),
      tempF: Math.round(raw.current.temp_f),
      feelsLikeC: Math.round(raw.current.feelslike_c),
      feelsLikeF: Math.round(raw.current.feelslike_f),
      conditionText: raw.current.condition.text,
      conditionCode: raw.current.condition.code,
      category: mapConditionCategory(raw.current.condition.code, raw.current.condition.text),
      isDay: raw.current.is_day === 1,
      windKph: Math.round(raw.current.wind_kph),
      windMph: Math.round(raw.current.wind_mph),
      windDir: raw.current.wind_dir,
      gustKph: Math.round(raw.current.gust_kph),
      gustMph: Math.round(raw.current.gust_mph),
      humidity: Math.round(raw.current.humidity),
      visKm: Math.round(raw.current.vis_km),
      visMiles: Math.round(raw.current.vis_miles),
      uv: Math.round(raw.current.uv),
      precipMm: Number((Number(raw.current.precip_mm) || 0).toFixed(1)),
      cloud: Math.round(raw.current.cloud),
    },
    today: {
      date: dayData.date,
      highC: Math.round(dayData.day.maxtemp_c),
      highF: Math.round(dayData.day.maxtemp_f),
      lowC: Math.round(dayData.day.mintemp_c),
      lowF: Math.round(dayData.day.mintemp_f),
      avgTempC: Math.round(dayData.day.avgtemp_c),
      avgTempF: Math.round(dayData.day.avgtemp_f),
      dailyChanceOfRain: Math.round(Number(dayData.day.daily_chance_of_rain) || 0),
      totalPrecipMm: Number((Number(dayData.day.totalprecip_mm) || 0).toFixed(1)),
      maxWindKph: Math.round(dayData.day.maxwind_kph),
      maxWindMph: Math.round(dayData.day.maxwind_mph),
      uv: Math.round(dayData.day.uv),
      sunrise: dayData.astro.sunrise,
      sunset: dayData.astro.sunset,
      conditionText: dayData.day.condition.text,
      category: mapConditionCategory(dayData.day.condition.code, dayData.day.condition.text),
      hourly,
      allHours,
      dayparts,
    },
    attribution: {
      provider: 'WeatherAPI',
      cached,
    },
  };
}

function sendError(res: Response, status: number, payload: ApiErrorPayload): void {
  res.status(status).json(payload);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Permissions-Policy', 'geolocation=(self)');
  next();
});

app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store');
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(clientIp);
  if (!bucket || now > bucket.resetAt) {
    if (rateBuckets.size > 2000) rateBuckets.clear();
    rateBuckets.set(clientIp, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > RATE_LIMIT_MAX_REQUESTS) {
    sendError(res, 429, {
      code: 'RATE_LIMITED',
      error: 'Too many weather requests right now. Please wait a moment and try again.',
    });
    return;
  }
  next();
});

app.get('/api/weather', async (req: Request, res: Response) => {
  const apiKey = process.env.New_Weather_API?.trim();
  if (!apiKey) {
    sendError(res, 503, {
      code: 'MISSING_KEY',
      error: 'The weather service is not configured yet. Please add New_Weather_API on the server.',
    });
    return;
  }

  const query = sanitizeQuery(req.query.q);
  if (!query) {
    sendError(res, 400, {
      code: 'INVALID_QUERY',
      error: 'Please enter a valid city name or PIN code (at least 2 characters).',
    });
    return;
  }

  const cacheKey = query.toLowerCase();
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh) {
    const cached = getValidCache(weatherCache, cacheKey);
    if (cached) {
      res.json({
        ...cached,
        attribution: { ...cached.attribution, cached: true },
      });
      return;
    }
  }

  try {
    const url = new URL(`${WEATHER_API_BASE}/forecast.json`);
    url.searchParams.set('key', apiKey);
    url.searchParams.set('q', query);
    url.searchParams.set('days', '1');
    url.searchParams.set('aqi', 'no');
    url.searchParams.set('alerts', 'no');

    const upstream = await fetch(url.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      let providerCode: number | undefined;
      try {
        const errBody = (await upstream.json()) as { error?: { code?: number } };
        providerCode = errBody.error?.code;
      } catch {
        // Ignore parse failure and fall back to HTTP status handling
      }

      if (providerCode === 1006 || upstream.status === 400) {
        sendError(res, 404, {
          code: 'NOT_FOUND',
          error: 'We could not find a matching location. Try a city like Chennai, Bengaluru, Mumbai, or Vellore.',
        });
        return;
      }
      if (upstream.status === 401 || upstream.status === 403) {
        sendError(res, 502, {
          code: 'UPSTREAM_ERROR',
          error: 'Weather data could not be retrieved right now. Please try again later.',
        });
        return;
      }
      if (upstream.status === 429) {
        sendError(res, 429, {
          code: 'RATE_LIMITED',
          error: 'The weather service is busy right now. Please retry in a few seconds.',
        });
        return;
      }

      sendError(res, 502, {
        code: 'UPSTREAM_ERROR',
        error: 'Unable to retrieve weather data right now. Please try again.',
      });
      return;
    }

    const raw = (await upstream.json()) as RawWeatherApiForecast;
    if (!raw?.location || !raw?.current || !raw?.forecast?.forecastday?.length) {
      sendError(res, 502, {
        code: 'UPSTREAM_ERROR',
        error: 'Received incomplete weather details. Please try again.',
      });
      return;
    }

    const payload = transformForecast(raw, false);
    setBoundedCache(weatherCache, cacheKey, payload, WEATHER_CACHE_TTL_MS);
    res.json(payload);
  } catch (err: unknown) {
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    if (isTimeout) {
      sendError(res, 504, {
        code: 'TIMEOUT',
        error: 'The weather service took too long to respond. Please try again.',
      });
      return;
    }
    sendError(res, 502, {
      code: 'UPSTREAM_ERROR',
      error: 'Unable to connect to the weather service. Please check your connection and try again.',
    });
  }
});

app.get('/api/locations', async (req: Request, res: Response) => {
  const apiKey = process.env.New_Weather_API?.trim();
  if (!apiKey) {
    res.json({ suggestions: [] });
    return;
  }

  const query = sanitizeQuery(req.query.q);
  if (!query) {
    res.json({ suggestions: [] });
    return;
  }

  const cacheKey = query.toLowerCase();
  const cached = getValidCache(searchCache, cacheKey);
  if (cached) {
    res.json({ suggestions: cached });
    return;
  }

  try {
    const url = new URL(`${WEATHER_API_BASE}/search.json`);
    url.searchParams.set('key', apiKey);
    url.searchParams.set('q', query);

    const upstream = await fetch(url.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      res.json({ suggestions: [] });
      return;
    }

    const raw = (await upstream.json()) as RawWeatherApiSearchItem[];
    const suggestions: LocationSuggestion[] = (Array.isArray(raw) ? raw : []).slice(0, 6).map((item, idx) => ({
      id: String(item.id ?? `${item.name}-${idx}`),
      name: item.name,
      region: item.region,
      country: item.country,
      label: formatLocationLabel(item.name, item.region, item.country),
      lat: Number(item.lat),
      lon: Number(item.lon),
    }));

    setBoundedCache(searchCache, cacheKey, suggestions, SEARCH_CACHE_TTL_MS);
    res.json({ suggestions });
  } catch {
    res.json({ suggestions: [] });
  }
});

app.use('/api', (_req: Request, res: Response) => {
  sendError(res, 404, {
    code: 'NOT_FOUND',
    error: 'The requested API endpoint does not exist.',
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'deny' }));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LookUp Weather server listening on http://localhost:${PORT}`);
  });
}

startServer().catch(() => {
  console.error('Failed to start LookUp Weather server.');
  process.exit(1);
});
