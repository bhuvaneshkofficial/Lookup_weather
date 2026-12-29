import type { IncomingMessage, ServerResponse } from 'node:http';

const WEATHER_API_BASE = 'https://api.weatherapi.com/v1';
const UPSTREAM_TIMEOUT_MS = 8000;

export type WeatherCategory = 'clear' | 'partly_cloudy' | 'cloudy' | 'rain' | 'storm' | 'fog' | 'snow';

export interface HourlySlot {
  timeEpoch: number;
  timeLabel: string;
  hour24: number;
  tempC: number;
  tempF: number;
  feelsLikeC: number;
  feelsLikeF: number;
  conditionText: string;
  conditionCode: number;
  category: WeatherCategory;
  chanceOfRain: number;
  precipMm: number;
  windKph: number;
  windMph: number;
  windDir: string;
  humidity: number;
  uv: number;
  visKm: number;
  visMiles: number;
  isDay: boolean;
}

export interface DaypartSummary {
  id: 'morning' | 'afternoon' | 'evening';
  label: string;
  timeRange: string;
  tempC: number;
  tempF: number;
  conditionText: string;
  category: WeatherCategory;
  chanceOfRain: number;
  windKph: number;
  windMph: number;
  isDay: boolean;
}

export function getWeatherApiKey(): string | undefined {
  return process.env.New_Weather_API?.trim() || undefined;
}

export function getSearchParam(req: IncomingMessage, key: string): string | null {
  try {
    const rawUrl = req.url || '/';
    const parsed = new URL(rawUrl, 'http://localhost');
    return parsed.searchParams.get(key);
  } catch {
    return null;
  }
}

export function setSecurityHeaders(res: ServerResponse, cacheControl = 'no-store'): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function sendJson(res: ServerResponse, status: number, body: unknown, cacheControl = 'no-store'): void {
  setSecurityHeaders(res, cacheControl);
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

export function sanitizeQuery(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 100) return null;

  const coordMatch = trimmed.match(/^(-?\d{1,3}(?:\.\d{1,6})?)\s*,\s*(-?\d{1,3}(?:\.\d{1,6})?)$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return `${lat.toFixed(4)},${lon.toFixed(4)}`;
  }

  if (!/^[\p{L}\p{N}\s,.'\-()]+$/u.test(trimmed)) return null;
  return trimmed;
}

export function mapConditionCategory(code: number, text: string): WeatherCategory {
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

export function formatHourLabel(hour24: number): string {
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

export function formatLocalTime(localtime: string): { timeFormatted: string; dateFormatted: string; hour24: number } {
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
    const dt = new Date(Date.UTC(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3])));
    dateFormatted = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }).format(dt);
  }

  return { timeFormatted, dateFormatted, hour24 };
}

export function formatLocationLabel(name: string, region: string, country: string): string {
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

export async function fetchUpstreamJson(endpoint: 'forecast.json' | 'search.json', params: Record<string, string>) {
  const url = new URL(`${WEATHER_API_BASE}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return fetch(url.toString(), {
    method: 'GET',
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: { Accept: 'application/json' },
  });
}
