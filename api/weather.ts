import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  fetchUpstreamJson,
  formatHourLabel,
  formatLocalTime,
  formatLocationLabel,
  getSearchParam,
  getWeatherApiKey,
  mapConditionCategory,
  sanitizeQuery,
  sendJson,
  type DaypartSummary,
  type HourlySlot,
} from './_lib/weather.js';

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
      astro: { sunrise: string; sunset: string };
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

function pickDaypart(
  allHours: HourlySlot[],
  id: DaypartSummary['id'],
  label: string,
  timeRange: string,
  targetHour: number,
  windowStart: number,
  windowEnd: number
): DaypartSummary {
  const windowHours = allHours.filter((h) => h.hour24 >= windowStart && h.hour24 <= windowEnd);
  const rep = allHours.find((h) => h.hour24 === targetHour) || windowHours[0] || allHours[0];
  return {
    id,
    label,
    timeRange,
    tempC: rep ? Math.round(rep.tempC) : 0,
    tempF: rep ? Math.round(rep.tempF) : 32,
    conditionText: rep ? rep.conditionText : 'Clear',
    category: rep ? rep.category : 'clear',
    chanceOfRain: Math.round(windowHours.reduce((m, h) => Math.max(m, h.chanceOfRain), 0)),
    windKph: Math.round(windowHours.reduce((m, h) => Math.max(m, h.windKph), 0)),
    windMph: Math.round(windowHours.reduce((m, h) => Math.max(m, h.windMph), 0)),
    isDay: rep ? rep.isDay : id !== 'evening',
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { code: 'INVALID_QUERY', error: 'Method not allowed.' });
    return;
  }

  const apiKey = getWeatherApiKey();
  if (!apiKey) {
    sendJson(res, 503, {
      code: 'MISSING_KEY',
      error: 'The weather service is not configured yet. Please add New_Weather_API on the server.',
    });
    return;
  }

  const query = sanitizeQuery(getSearchParam(req, 'q'));
  if (!query) {
    sendJson(res, 400, {
      code: 'INVALID_QUERY',
      error: 'Please enter a valid city name or PIN code (at least 2 characters).',
    });
    return;
  }

  const forceRefresh = getSearchParam(req, 'refresh') === '1';

  try {
    const upstream = await fetchUpstreamJson('forecast.json', {
      key: apiKey,
      q: query,
      days: '1',
      aqi: 'no',
      alerts: 'no',
    });

    if (!upstream.ok) {
      let providerCode: number | undefined;
      try {
        const errBody = (await upstream.json()) as { error?: { code?: number } };
        providerCode = errBody.error?.code;
      } catch {
        // Ignore parse failure
      }

      if (providerCode === 1006 || upstream.status === 400) {
        sendJson(res, 404, {
          code: 'NOT_FOUND',
          error: 'We could not find a matching location. Try a city like Chennai, Bengaluru, Mumbai, or Vellore.',
        });
        return;
      }
      if (upstream.status === 429) {
        sendJson(res, 429, {
          code: 'RATE_LIMITED',
          error: 'The weather service is busy right now. Please retry in a few seconds.',
        });
        return;
      }
      sendJson(res, 502, {
        code: 'UPSTREAM_ERROR',
        error: 'Unable to retrieve weather data right now. Please try again.',
      });
      return;
    }

    const raw = (await upstream.json()) as RawWeatherApiForecast;
    if (!raw?.location || !raw?.current || !raw?.forecast?.forecastday?.length) {
      sendJson(res, 502, {
        code: 'UPSTREAM_ERROR',
        error: 'Received incomplete weather details. Please try again.',
      });
      return;
    }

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

    const preferredHours = [7, 9, 12, 15, 18, 21];
    const picked = preferredHours
      .map((hr) => allHours.find((h) => h.hour24 === hr))
      .filter((slot): slot is HourlySlot => Boolean(slot));

    const hourly = picked.length === 6 ? picked : allHours.slice(0, 6);
    const dayparts: DaypartSummary[] = [
      pickDaypart(allHours, 'morning', 'Morning', '7–10 AM', 8, 7, 10),
      pickDaypart(allHours, 'afternoon', 'Afternoon', '12–4 PM', 14, 12, 16),
      pickDaypart(allHours, 'evening', 'Evening', '5–9 PM', 19, 17, 21),
    ];

    const normalizedName = raw.location.name.toLowerCase() === 'bangalore' ? 'Bengaluru' : raw.location.name;
    const rawUpdatedTime = raw.current.last_updated.split(' ')[1] || timeFormatted;
    const updatedFormatted = formatLocalTime(`${dayData.date} ${rawUpdatedTime}`).timeFormatted;

    const cacheHeader = forceRefresh ? 'no-store' : 's-maxage=300, stale-while-revalidate=600';
    sendJson(
      res,
      200,
      {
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
          lastUpdated: updatedFormatted,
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
          cached: false,
        },
      },
      cacheHeader
    );
  } catch (err: unknown) {
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    sendJson(res, isTimeout ? 504 : 502, {
      code: isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR',
      error: isTimeout
        ? 'The weather service took too long to respond. Please try again.'
        : 'Unable to connect to the weather service. Please check your connection and try again.',
    });
  }
}
