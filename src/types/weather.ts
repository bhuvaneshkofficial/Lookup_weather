export type TemperatureUnit = 'C' | 'F';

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

export interface WeatherResponse {
  location: {
    name: string;
    region: string;
    country: string;
    label: string;
    localtime: string;
    localtimeEpoch: number;
    timeFormatted: string;
    dateFormatted: string;
    hour24: number;
    tzId: string;
  };
  current: {
    lastUpdated: string;
    tempC: number;
    tempF: number;
    feelsLikeC: number;
    feelsLikeF: number;
    conditionText: string;
    conditionCode: number;
    category: WeatherCategory;
    isDay: boolean;
    windKph: number;
    windMph: number;
    windDir: string;
    gustKph: number;
    gustMph: number;
    humidity: number;
    visKm: number;
    visMiles: number;
    uv: number;
    precipMm: number;
    cloud: number;
  };
  today: {
    date: string;
    highC: number;
    highF: number;
    lowC: number;
    lowF: number;
    avgTempC: number;
    avgTempF: number;
    dailyChanceOfRain: number;
    totalPrecipMm: number;
    maxWindKph: number;
    maxWindMph: number;
    uv: number;
    sunrise: string;
    sunset: string;
    conditionText: string;
    category: WeatherCategory;
    hourly: HourlySlot[];
    allHours: HourlySlot[];
    dayparts: DaypartSummary[];
  };
  attribution: {
    provider: string;
    cached: boolean;
  };
}

export interface LocationSuggestion {
  id: string;
  name: string;
  region: string;
  country: string;
  label: string;
  lat: number;
  lon: number;
}

export interface ApiErrorPayload {
  error: string;
  code: 'INVALID_QUERY' | 'NOT_FOUND' | 'MISSING_KEY' | 'RATE_LIMITED' | 'TIMEOUT' | 'UPSTREAM_ERROR' | 'OFFLINE';
}
