import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Bus,
  Car,
  CheckCircle2,
  CloudSun,
  Droplets,
  Layers,
  MapPin,
  Moon,
  RefreshCw,
  Shirt,
  Sun,
  TrainFront,
  Umbrella,
  Wind,
} from 'lucide-react';
import type { ApiErrorPayload, TemperatureUnit, WeatherResponse } from './types/weather.ts';
import {
  buildCommuteAssessment,
  buildOutfitAssessment,
  formatDistance,
  formatTemp,
  formatWind,
  getGreetingForHour,
  type CommuteModeAdvice,
} from './utils/weatherAdvice.ts';
import { QUICK_INDIAN_CITIES, isSameCity } from './utils/indianCities.ts';
import { LocationSearch } from './components/LocationSearch.tsx';
import { HourlyForecastCard } from './components/HourlyForecastCard.tsx';
import { WeatherIcon, getHeroBackdropPath } from './components/WeatherIcon.tsx';
import {
  WeatherEmptyState,
  WeatherErrorState,
  WeatherLoadingSkeleton,
} from './components/WeatherStatesView.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { OfflineBanner } from './components/OfflineBanner.tsx';

const DEFAULT_CITY = 'Chennai';

export default function App() {
  const [unit, setUnit] = useState<TemperatureUnit>(() => {
    try {
      const saved = window.localStorage.getItem('lookup-weather-unit');
      return saved === 'F' ? 'F' : 'C';
    } catch {
      return 'C';
    }
  });

  const [query, setQuery] = useState<string>(DEFAULT_CITY);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiErrorPayload | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const activeRequestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('lookup-weather-unit', unit);
    } catch {
      // Ignore storage failures
    }
  }, [unit]);

  useEffect(() => {
    return () => {
      activeRequestRef.current?.abort();
    };
  }, []);

  const fetchWeather = useCallback(async (locationQuery: string, forceRefresh = false) => {
    const trimmed = locationQuery.trim();
    if (!trimmed) {
      setWeather(null);
      setError(null);
      setLoading(false);
      return;
    }

    activeRequestRef.current?.abort();
    const controller = new AbortController();
    activeRequestRef.current = controller;

    setQuery(trimmed);
    setError(null);

    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
      setWeather(null);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setWeather(null);
      setError({
        code: 'OFFLINE',
        error: 'Check your internet connection and retry.',
      });
      setLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      const queryParam =
        trimmed.toLowerCase() === 'bengaluru' ? 'Bengaluru, India' : trimmed;
      const url = `/api/weather?q=${encodeURIComponent(queryParam)}${forceRefresh ? '&refresh=1' : ''}`;
      const res = await fetch(url, { signal: controller.signal });
      if (controller.signal.aborted) return;

      if (!res.ok) {
        let payload: ApiErrorPayload = {
          code: 'UPSTREAM_ERROR',
          error: 'Unable to retrieve weather data right now. Please try again.',
        };
        try {
          const parsed = (await res.json()) as Partial<ApiErrorPayload>;
          if (parsed.error && parsed.code) {
            payload = { code: parsed.code, error: parsed.error };
          }
        } catch {
          // Keep default error copy
        }
        setWeather(null);
        setError(payload);
        return;
      }

      const data = (await res.json()) as WeatherResponse;
      if (controller.signal.aborted) return;
      setWeather(data);
      setError(null);
    } catch {
      if (controller.signal.aborted) return;
      setWeather(null);
      setError({
        code: navigator.onLine ? 'UPSTREAM_ERROR' : 'OFFLINE',
        error: navigator.onLine
          ? 'Could not reach the weather service. Please retry.'
          : 'Check your internet connection and retry.',
      });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchWeather(DEFAULT_CITY);
  }, [fetchWeather]);

  const handleUseCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setWeather(null);
      setError({
        code: 'INVALID_QUERY',
        error: 'Location access is not supported in this browser. Please search by city name.',
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const coords = `${position.coords.latitude.toFixed(4)},${position.coords.longitude.toFixed(4)}`;
        fetchWeather(coords);
      },
      () => {
        setIsLocating(false);
        setError({
          code: 'INVALID_QUERY',
          error: 'Could not access your current location. Search for a city name instead.',
        });
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  }, [fetchWeather]);

  const commute = useMemo(
    () => (weather ? buildCommuteAssessment(weather, unit) : null),
    [weather, unit]
  );
  const outfit = useMemo(
    () => (weather ? buildOutfitAssessment(weather, unit) : null),
    [weather, unit]
  );

  const heroBackdrop = weather
    ? getHeroBackdropPath(weather.current.category, weather.current.isDay)
    : '/src/assets/images/hero_partly_cloudy_1798091705864.jpg';

  const renderModeIcon = (id: CommuteModeAdvice['id'], className: string) => {
    switch (id) {
      case 'train':
        return <TrainFront className={className} aria-hidden="true" />;
      case 'bus':
        return <Bus className={className} aria-hidden="true" />;
      case 'car':
        return <Car className={className} aria-hidden="true" />;
      case 'bike':
      default:
        return <Bike className={className} aria-hidden="true" />;
    }
  };

  const renderOutfitIcon = (
    icon: 'umbrella' | 'layers' | 'sun' | 'wind' | 'shirt' | 'haze' | 'moon'
  ) => {
    switch (icon) {
      case 'umbrella':
        return <Umbrella className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />;
      case 'haze':
        return <Wind className="w-4 h-4 text-[#6B4F1D] shrink-0" aria-hidden="true" />;
      case 'wind':
        return <Wind className="w-4 h-4 text-[#3B6CB8] shrink-0" aria-hidden="true" />;
      case 'sun':
        return <Sun className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />;
      case 'moon':
        return <Moon className="w-4 h-4 text-[#1E40AF] shrink-0" aria-hidden="true" />;
      case 'shirt':
        return <Shirt className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />;
      case 'layers':
      default:
        return <Layers className="w-4 h-4 text-[#1E56B8] shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-dvh text-on-surface relative overflow-x-clip">
      <div className="max-w-7xl mx-auto p-3.5 sm:p-6 lg:p-7 min-h-dvh flex flex-col gap-5 sm:gap-6 relative z-10">
        {/* Top Bar: Luminous workspace header (two clean rows on phones, single row on sm+) */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sapphire-btn-active text-white flex items-center justify-center shrink-0">
                <CloudSun className="w-4.5 h-4.5 sm:w-5 sm:h-5" aria-hidden="true" />
              </div>
              <h1 className="font-headline text-base sm:text-xl font-bold tracking-tight text-primary whitespace-nowrap">
                LookUp Weather
              </h1>
            </div>

            <div className="flex sm:hidden items-center gap-1.5 shrink-0">
              <PWAInstallButton />
              <div
                className="inline-flex items-center min-h-[38px] bg-gradient-to-b from-white to-[#F4F8FF] border border-[#C0D2EC] rounded-full p-0.5 shrink-0 shadow-[0_8px_20px_-10px_rgba(18,58,130,0.2)]"
                role="group"
                aria-label="Temperature unit"
              >
                <button
                  type="button"
                  onClick={() => setUnit('C')}
                  aria-pressed={unit === 'C'}
                  className={`min-h-[30px] px-2.5 py-1 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    unit === 'C'
                      ? 'sapphire-btn-active text-white'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('F')}
                  aria-pressed={unit === 'F'}
                  className={`min-h-[30px] px-2.5 py-1 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    unit === 'F'
                      ? 'sapphire-btn-active text-white'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1 sm:justify-end min-w-0">
            <LocationSearch
              onSelectLocation={(q) => fetchWeather(q)}
              onUseCurrentLocation={handleUseCurrentLocation}
              isLocating={isLocating}
              quickCities={QUICK_INDIAN_CITIES}
              activeCityName={weather?.location.name}
            />

            <div className="hidden sm:flex items-center gap-2.5 shrink-0">
              <PWAInstallButton />
              <div
                className="inline-flex items-center min-h-[40px] bg-gradient-to-b from-white to-[#F4F8FF] border border-[#C0D2EC] rounded-full p-1 shrink-0 shadow-[0_8px_20px_-10px_rgba(18,58,130,0.2)]"
                role="group"
                aria-label="Temperature unit"
              >
                <button
                  type="button"
                  onClick={() => setUnit('C')}
                  aria-pressed={unit === 'C'}
                  className={`min-h-[32px] px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    unit === 'C'
                      ? 'sapphire-btn-active text-white'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('F')}
                  aria-pressed={unit === 'F'}
                  className={`min-h-[32px] px-3.5 py-1 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    unit === 'F'
                      ? 'sapphire-btn-active text-white'
                      : 'text-on-surface-variant hover:text-primary'
                  }`}
                >
                  °F
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        {loading ? (
          <WeatherLoadingSkeleton queryLabel={query} />
        ) : !weather && !error ? (
          <WeatherEmptyState
            quickCities={QUICK_INDIAN_CITIES}
            onSelectCity={(city) => fetchWeather(city)}
            onUseCurrentLocation={handleUseCurrentLocation}
          />
        ) : error ? (
          <WeatherErrorState
            error={error}
            attemptedQuery={query}
            onRetry={() => fetchWeather(query || DEFAULT_CITY)}
            onSelectFallbackCity={(city) => fetchWeather(city)}
            quickCities={QUICK_INDIAN_CITIES}
          />
        ) : weather && commute && outfit ? (
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-5 lg:gap-6 items-stretch flex-1">
            {/* MOBILE-ONLY FIRST CARD: Native Current Weather Hero (< lg) */}
            <section className="lg:hidden relative rounded-3xl overflow-hidden hero-shadow bg-[#0A2253] text-white p-5 flex flex-col gap-5">
              <img
                src={heroBackdrop}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-[#071A42]/90 via-[#0E3173]/84 to-[#0A2253]/96"
                aria-hidden="true"
              />

              {/* Top row: City pill + Refresh */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 bg-[#06183A]/75 backdrop-blur-md border border-white/25 rounded-full px-3.5 py-1.5 text-sm font-semibold text-white min-w-0">
                  <MapPin className="w-4 h-4 shrink-0 text-[#DCEAFF]" aria-hidden="true" />
                  <span className="truncate">{weather.location.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchWeather(query, true)}
                  disabled={isRefreshing}
                  aria-label="Refresh weather data"
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full bg-white/12 border border-white/20 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Center hero: Current Temperature & Condition FIRST */}
              <div className="relative z-10 flex items-center justify-between gap-4 py-1">
                <div>
                  <div className="font-display text-[58px] font-bold text-white tabular-nums tracking-tight leading-none">
                    {formatTemp(weather.current.tempC, weather.current.tempF, unit)}
                  </div>
                  <p className="font-headline text-lg font-semibold text-white mt-1.5">
                    {weather.current.conditionText}
                  </p>
                  <p className="text-xs text-[#DCEAFF] mt-0.5 tabular-nums">
                    Feels {formatTemp(weather.current.feelsLikeC, weather.current.feelsLikeF, unit)}{' '}
                    · H {formatTemp(weather.today.highC, weather.today.highF, unit)} / L{' '}
                    {formatTemp(weather.today.lowC, weather.today.lowF, unit)}
                  </p>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-white/12 border border-white/22 flex items-center justify-center shrink-0 shadow-inner">
                  <WeatherIcon
                    category={weather.current.category}
                    isDay={weather.current.isDay}
                    className="w-11 h-11 text-white"
                  />
                </div>
              </div>

              {/* Commute summary & local timestamp */}
              <div className="relative z-10 flex flex-col gap-2.5 pt-3.5 border-t border-white/16">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#CFE2FF] tabular-nums">
                    {weather.location.timeFormatted} · {weather.location.dateFormatted} · Updated {weather.current.lastUpdated}
                    {commute.placeContext.contextLabel ? ` · ${commute.placeContext.contextLabel}` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <p className="font-headline text-base font-semibold text-white leading-snug">
                    {commute.heroSummary}
                  </p>
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold sm:whitespace-nowrap ${
                      commute.tone === 'success'
                        ? 'bg-white/95 text-[#08472A]'
                        : commute.tone === 'danger'
                          ? 'bg-[#FDE2E0] text-[#741E14]'
                          : 'bg-[#FCEFD5] text-[#5C3404]'
                    }`}
                  >
                    {commute.tone === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0B6B40]" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{commute.heroPill}</span>
                  </div>
                </div>
              </div>

              {/* Compact 2×2 key metrics */}
              <div className="relative z-10 grid grid-cols-2 gap-2">
                <div className="sapphire-tile rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#CFE2FF] block">Wind</span>
                  <span className="font-headline text-sm font-semibold text-white tabular-nums">
                    {formatWind(weather.current.windKph, weather.current.windMph, unit)}{' '}
                    {weather.current.windDir}
                  </span>
                </div>
                <div className="sapphire-tile rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#CFE2FF] block">Humidity</span>
                  <span className="font-headline text-sm font-semibold text-white tabular-nums">
                    {weather.current.humidity}%
                  </span>
                </div>
                <div className="sapphire-tile rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#CFE2FF] block">Visibility</span>
                  <span className="font-headline text-sm font-semibold text-white tabular-nums">
                    {formatDistance(weather.current.visKm, weather.current.visMiles, unit)}
                  </span>
                </div>
                <div className="sapphire-tile rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-[#CFE2FF] block">Rain today</span>
                  <span className="font-headline text-sm font-semibold text-white tabular-nums inline-flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-[#BFDBFE]" aria-hidden="true" />
                    {weather.today.dailyChanceOfRain}%
                  </span>
                </div>
              </div>

              {/* Quick Indian cities (cleanly wrapped — zero horizontal scroll) */}
              <div className="relative z-10 flex flex-wrap items-center gap-1.5">
                {QUICK_INDIAN_CITIES.map((city) => {
                  const isActive = isSameCity(weather.location.name, city);
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => fetchWeather(city)}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-[#0B2351] shadow-sm'
                          : 'bg-[#06183A]/55 text-[#EAF2FF] border border-white/15 hover:bg-white/16'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* LEFT MAIN WORKSPACE (8 cols) */}
            <main className="lg:col-span-8 flex flex-col gap-5 lg:gap-6">
              {/* Atmospheric Sapphire Hero Banner (Desktop only — mobile sees Current Weather Hero first) */}
              <section className="hidden lg:flex relative rounded-3xl overflow-hidden hero-shadow bg-[#0E2F73] text-white min-h-[222px] flex-col justify-between p-7">
                <img
                  src={heroBackdrop}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-65"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-br from-[#071A42]/92 via-[#0F357C]/78 to-[#1E56C4]/58"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#DCEAFF] tracking-wide">
                      {getGreetingForHour(weather.location.hour24)} · Today’s commute brief
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white tabular-nums tracking-tight leading-tight mt-1">
                      {weather.location.timeFormatted}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-[#DCEAFF] mt-1">
                      <span>{weather.location.dateFormatted}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Updated {weather.current.lastUpdated}</span>
                      {commute.placeContext.contextLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{commute.placeContext.contextLabel}</span>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => fetchWeather(query, true)}
                        disabled={isRefreshing}
                        aria-label="Refresh weather data"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:underline ml-1 disabled:opacity-60 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1.5 bg-[#06183A]/75 backdrop-blur-md border border-white/25 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm">
                    <MapPin className="w-4 h-4 shrink-0 text-[#DCEAFF]" aria-hidden="true" />
                    <span className="whitespace-nowrap">{weather.location.label}</span>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 mt-6 pt-4 border-t border-white/20">
                  <div className="max-w-lg">
                    <span className="text-xs font-medium text-[#DCEAFF]">
                      Today’s summary
                    </span>
                    <p className="font-headline text-xl font-semibold text-white leading-snug text-balance mt-0.5">
                      {commute.heroSummary}
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shadow-sm ${
                      commute.tone === 'success'
                        ? 'bg-white/95 text-[#0B4A2E]'
                        : commute.tone === 'danger'
                          ? 'bg-[#FEE4E2] text-[#7A271A]'
                          : 'bg-[#FEF2DE] text-[#663A06]'
                    }`}
                  >
                    {commute.tone === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0F6A43]" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{commute.heroPill}</span>
                  </div>
                </div>
              </section>

              {/* Today's Hourly Forecast Card (key resets active hour when switching city) */}
              <HourlyForecastCard
                key={`${weather.location.label}-${weather.today.date}`}
                hourly={weather.today.hourly}
                currentHour24={weather.location.hour24}
                unit={unit}
                sunrise={weather.today.sunrise}
                sunset={weather.today.sunset}
              />

              {/* Bottom Two-Column Row: Commute Mode Advisor + Outfit Guide */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* Commute Mode Advisor Card (Bus / Train / Bike / Car) */}
                <article className="glass-card rounded-3xl p-6 flex flex-col justify-between gap-5 h-full">
                  <div className="flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#DCEAFF] to-[#EEF5FF] border border-[#BFD4F4] flex items-center justify-center shrink-0">
                          <TrainFront className="w-4 h-4 text-[#0E3173]" aria-hidden="true" />
                        </span>
                        <h3 className="font-headline text-xl font-semibold text-primary tracking-tight">
                          Commute outlook
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          commute.tone === 'success'
                            ? 'bg-success-container text-on-success-container'
                            : commute.tone === 'danger'
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {commute.tone === 'success' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Umbrella className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        {commute.statusLabel}
                      </span>
                    </header>

                    {commute.railNotice && (
                      <p className="text-xs font-medium text-[#344B6E] -mt-1.5 leading-snug">
                        {commute.railNotice}
                      </p>
                    )}

                    {/* 4-Mode Comparison Grid: Train, Bus, Car, Bike */}
                    <div className="grid grid-cols-1 min-[390px]:grid-cols-2 gap-2.5">
                      {commute.modes.map((mode) => (
                        <div
                          key={mode.id}
                          className={`rounded-2xl p-3.5 flex flex-col gap-1.5 transition-colors ${
                            mode.tone === 'muted'
                              ? 'bg-[#F1F5FA] border border-dashed border-[#B9C9E0] opacity-85'
                              : mode.recommended
                                ? 'bg-gradient-to-br from-[#E2EEFF] to-[#F2F7FF] border border-[#1D4ED8]/55 shadow-[0_6px_16px_-8px_rgba(29,78,216,0.34)]'
                                : 'glass-well'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 font-semibold text-sm ${
                                mode.tone === 'muted' ? 'text-[#42556E]' : 'text-primary'
                              }`}
                            >
                              {renderModeIcon(
                                mode.id,
                                mode.tone === 'muted'
                                  ? 'w-4 h-4 text-[#64748B]'
                                  : mode.recommended
                                    ? 'w-4 h-4 text-[#1D4ED8]'
                                    : 'w-4 h-4 text-[#344B6E]'
                              )}
                              {mode.label}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${
                                mode.tone === 'muted'
                                  ? 'bg-[#E4ECF5] text-[#42556E]'
                                  : mode.tone === 'success'
                                    ? 'bg-success-container text-on-success-container'
                                    : mode.tone === 'danger'
                                      ? 'bg-error-container text-on-error-container'
                                      : mode.tone === 'warning'
                                        ? 'bg-warning-container text-on-warning-container'
                                        : 'bg-[#DCE7FA] text-[#0B2351]'
                              }`}
                            >
                              {mode.rating}
                            </span>
                          </div>
                          <p
                            className={`text-xs leading-snug ${
                              mode.tone === 'muted' ? 'text-[#4A5D78]' : 'text-[#243957]'
                            }`}
                          >
                            {mode.reason}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Morning / Evening Windows */}
                    <div className="flex flex-col">
                      <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[#C7D7EE]">
                        <span className="text-xs font-semibold text-on-surface">
                          Morning (7–9 AM){' '}
                          {commute.morningPassed && (
                            <span className="font-normal text-on-surface-variant">· Earlier</span>
                          )}
                        </span>
                        <span
                          className={`text-xs text-right ${
                            commute.morningTone === 'success'
                              ? 'text-success font-semibold'
                              : commute.morningTone === 'warning'
                                ? 'text-warning font-semibold'
                                : 'text-[#2E3F57] font-medium'
                          }`}
                        >
                          {commute.morningCondition}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs font-semibold text-on-surface">
                          Evening (5–7 PM){' '}
                          {commute.eveningPassed && (
                            <span className="font-normal text-on-surface-variant">· Earlier</span>
                          )}
                        </span>
                        <span
                          className={`text-xs text-right ${
                            commute.eveningTone === 'success'
                              ? 'text-success font-semibold'
                              : commute.eveningTone === 'warning'
                                ? 'text-warning font-semibold'
                                : 'text-[#2E3F57] font-medium'
                          }`}
                        >
                          {commute.eveningCondition}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#24344B] glass-well rounded-2xl p-3.5 leading-relaxed">
                    {commute.guidanceNote}
                  </p>
                </article>

                {/* Outfit Guide Card */}
                <article className="glass-card rounded-3xl p-6 flex flex-col justify-between gap-5 h-full">
                  <div className="flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#DCEAFF] to-[#EEF5FF] border border-[#BFD4F4] flex items-center justify-center shrink-0">
                          <Shirt className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                        </span>
                        <h3 className="font-headline text-xl font-semibold text-primary tracking-tight">
                          Outfit guide
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-semibold text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatTemp(weather.today.lowC, weather.today.lowF, unit)} –{' '}
                        {formatTemp(weather.today.highC, weather.today.highF, unit)}
                      </span>
                    </header>

                    {outfit.hillNote && (
                      <p className="text-xs font-medium text-[#163E8A] -mt-1.5 leading-snug">
                        {outfit.hillNote}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2.5 glass-well rounded-2xl p-3.5">
                      <div>
                        <span className="text-xs font-medium text-on-surface-variant block">
                          Feels like
                        </span>
                        <span className="font-headline text-base font-bold text-on-surface tabular-nums">
                          {formatTemp(weather.current.feelsLikeC, weather.current.feelsLikeF, unit)}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-on-surface-variant block">
                          Humidity
                        </span>
                        <span className="font-headline text-base font-bold text-on-surface tabular-nums">
                          {weather.current.humidity}%
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-on-surface-variant block">
                          UV now
                        </span>
                        <span className="font-headline text-base font-bold text-on-surface tabular-nums">
                          {outfit.currentUvLabel}
                        </span>
                        <span className="text-[11px] font-medium text-on-surface-variant block tabular-nums">
                          Peak {weather.today.uv}
                        </span>
                      </div>
                    </div>

                    <ul className="flex flex-col gap-2.5">
                      {outfit.recommendations.map((rec) => (
                        <li
                          key={rec.id}
                          className="flex items-start gap-3 rounded-2xl glass-well px-3.5 py-2.5"
                        >
                          <span className="mt-0.5">{renderOutfitIcon(rec.icon)}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface">{rec.title}</p>
                            <p className="text-sm text-[#24344B] leading-snug mt-0.5">
                              {rec.text}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <p className="text-xs sm:text-sm text-[#24344B] glass-well rounded-2xl p-3.5 leading-relaxed">
                    <span className="font-semibold text-on-surface">Footwear: </span>
                    {outfit.footwearNote}
                  </p>
                </article>
              </div>
            </main>

            {/* MOBILE-ONLY: Today at a Glance Summary Card (< lg) */}
            <section className="lg:hidden sapphire-panel text-[#EAF2FF] rounded-3xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-headline text-base font-semibold text-white">
                  Today at a glance
                </h3>
                <span className="text-xs text-[#CFE2FF]">{weather.attribution.provider}</span>
              </div>
              <div className="flex flex-col gap-2">
                {weather.today.dayparts.map((part) => (
                  <div
                    key={part.id}
                    className="sapphire-tile-subtle flex items-center justify-between rounded-2xl px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <WeatherIcon
                        category={part.category}
                        isDay={part.isDay}
                        className="w-5 h-5 text-[#DCEAFF] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{part.label}</p>
                        <p className="text-xs text-[#CFE2FF] truncate tabular-nums">
                          {part.conditionText} · {part.chanceOfRain}%
                        </p>
                      </div>
                    </div>
                    <span className="font-headline text-base font-semibold text-white tabular-nums shrink-0 ml-2">
                      {formatTemp(part.tempC, part.tempF, unit)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* RIGHT CURRENT CONDITIONS PANEL (4 cols, Desktop only) */}
            <aside className="hidden lg:flex lg:col-span-4 sapphire-panel text-[#EAF2FF] rounded-3xl p-6 sm:p-7 flex-col justify-between gap-6">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#DCEAFF] tracking-wide">
                    Current weather
                  </span>
                  <span className="text-xs font-medium text-[#CFE2FF] tabular-nums whitespace-nowrap">
                    {weather.current.isDay ? 'Daytime' : 'Evening'} · Live
                  </span>
                </div>

                {/* Big Temperature & Condition */}
                <div className="flex flex-col items-center text-center py-4 border-b border-white/15">
                  <div className="w-16 h-16 rounded-2xl bg-white/12 border border-white/22 flex items-center justify-center mb-3 shadow-inner">
                    <WeatherIcon
                      category={weather.current.category}
                      isDay={weather.current.isDay}
                      className="w-9 h-9 text-white"
                    />
                  </div>
                  <div className="font-display text-5xl sm:text-6xl font-bold text-white tabular-nums tracking-tight leading-none">
                    {formatTemp(weather.current.tempC, weather.current.tempF, unit)}
                  </div>
                  <p className="font-headline text-xl font-semibold text-white mt-2">
                    {weather.current.conditionText}
                  </p>
                  <p className="text-sm text-[#DCEAFF] mt-1 tabular-nums">
                    Feels like {formatTemp(weather.current.feelsLikeC, weather.current.feelsLikeF, unit)}{' '}
                    · High {formatTemp(weather.today.highC, weather.today.highF, unit)} / Low{' '}
                    {formatTemp(weather.today.lowC, weather.today.lowF, unit)}
                  </p>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="sapphire-tile rounded-2xl p-4">
                    <span className="text-xs font-medium text-[#CFE2FF] block">
                      Wind
                    </span>
                    <span className="font-headline text-base font-semibold text-white tabular-nums mt-0.5 block">
                      {formatWind(weather.current.windKph, weather.current.windMph, unit)}{' '}
                      {weather.current.windDir}
                    </span>
                  </div>
                  <div className="sapphire-tile rounded-2xl p-4">
                    <span className="text-xs font-medium text-[#CFE2FF] block">
                      Humidity
                    </span>
                    <span className="font-headline text-base font-semibold text-white tabular-nums mt-0.5 block">
                      {weather.current.humidity}%
                    </span>
                  </div>
                  <div className="sapphire-tile rounded-2xl p-4">
                    <span className="text-xs font-medium text-[#CFE2FF] block">
                      Visibility
                    </span>
                    <span className="font-headline text-base font-semibold text-white tabular-nums mt-0.5 block">
                      {formatDistance(weather.current.visKm, weather.current.visMiles, unit)}
                    </span>
                  </div>
                  <div className="sapphire-tile rounded-2xl p-4">
                    <span className="text-xs font-medium text-[#CFE2FF] block">
                      Rain today
                    </span>
                    <span className="font-headline text-base font-semibold text-white tabular-nums mt-0.5 inline-flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-[#BFDBFE]" aria-hidden="true" />
                      {weather.today.dailyChanceOfRain}%
                    </span>
                  </div>
                </div>

                {/* Today's Daypart Breakdown */}
                <div className="flex flex-col gap-2.5">
                  <h3 className="font-headline text-base font-semibold text-white">
                    Today at a glance
                  </h3>
                  {weather.today.dayparts.map((part) => (
                    <div
                      key={part.id}
                      className="sapphire-tile-subtle flex items-center justify-between rounded-2xl px-4 py-3 transition-colors duration-150 hover:bg-white/14"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <WeatherIcon
                          category={part.category}
                          isDay={part.isDay}
                          className="w-5 h-5 text-[#DCEAFF] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white">{part.label}</p>
                          <p className="text-xs text-[#CFE2FF] truncate tabular-nums">
                            {part.conditionText} · {part.chanceOfRain}%
                          </p>
                        </div>
                      </div>
                      <span className="font-headline text-base font-semibold text-white tabular-nums shrink-0 ml-2">
                        {formatTemp(part.tempC, part.tempF, unit)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick-Pick Indian Locations */}
              <div className="pt-4 border-t border-white/15 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-[#CFE2FF]">
                  <span className="font-medium">Quick locations · India</span>
                  <span>{weather.attribution.provider}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_INDIAN_CITIES.map((city) => {
                    const isActive = isSameCity(weather.location.name, city);
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => fetchWeather(city)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-white text-[#0B2351] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.35)]'
                            : 'bg-[#06183A]/55 text-[#EAF2FF] border border-white/14 hover:bg-white/16'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        ) : null}
      </div>
      <OfflineBanner />
    </div>
  );
}
