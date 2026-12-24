import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  fetchUpstreamJson,
  formatLocationLabel,
  getSearchParam,
  getWeatherApiKey,
  sanitizeQuery,
  sendJson,
} from './_lib/weather.js';

interface RawWeatherApiSearchItem {
  id?: number;
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { suggestions: [] });
    return;
  }

  const apiKey = getWeatherApiKey();
  if (!apiKey) {
    sendJson(res, 200, { suggestions: [] });
    return;
  }

  const query = sanitizeQuery(getSearchParam(req, 'q'));
  if (!query) {
    sendJson(res, 200, { suggestions: [] });
    return;
  }

  try {
    const upstream = await fetchUpstreamJson('search.json', { key: apiKey, q: query });
    if (!upstream.ok) {
      sendJson(res, 200, { suggestions: [] });
      return;
    }

    const raw = (await upstream.json()) as RawWeatherApiSearchItem[];
    const suggestions = (Array.isArray(raw) ? raw : []).slice(0, 6).map((item, idx) => ({
      id: String(item.id ?? `${item.name}-${idx}`),
      name: item.name,
      region: item.region,
      country: item.country,
      label: formatLocationLabel(item.name, item.region, item.country),
      lat: Number(item.lat),
      lon: Number(item.lon),
    }));

    sendJson(res, 200, { suggestions });
  } catch {
    sendJson(res, 200, { suggestions: [] });
  }
}
