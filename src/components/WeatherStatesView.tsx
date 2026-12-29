import { AlertTriangle, Compass, RefreshCw, WifiOff } from 'lucide-react';
import type { ApiErrorPayload } from '../types/weather.ts';

interface LoadingSkeletonProps {
  queryLabel?: string;
}

export function WeatherLoadingSkeleton({ queryLabel }: LoadingSkeletonProps) {
  return (
    <div
      className="flex flex-col-reverse lg:grid lg:grid-cols-12 gap-5 lg:gap-6 items-stretch animate-pulse"
      role="status"
      aria-live="polite"
      aria-label={queryLabel ? `Loading weather for ${queryLabel}` : 'Loading weather'}
    >
      <div className="lg:col-span-8 flex flex-col gap-5 lg:gap-6">
        <div className="hidden lg:flex rounded-3xl sapphire-panel min-h-[222px] p-6 sm:p-7 flex-col justify-between">
          <div className="flex justify-between items-start gap-4">
            <div className="space-y-3">
              <div className="h-3.5 w-44 rounded bg-white/25" />
              <div className="h-10 w-40 rounded bg-white/30" />
              <div className="h-4 w-56 rounded bg-white/20" />
            </div>
            <div className="h-9 w-36 rounded-full bg-white/20" />
          </div>
          <div className="pt-4 border-t border-white/15 flex justify-between items-end gap-4">
            <div className="space-y-2 w-2/3">
              <div className="h-3 w-24 rounded bg-white/20" />
              <div className="h-6 w-full rounded bg-white/25" />
            </div>
            <div className="h-8 w-44 rounded-xl bg-white/20" />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-5">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <div className="h-5 w-48 rounded bg-[#CFDFF5]" />
              <div className="h-3.5 w-64 rounded bg-[#E3ECFA]" />
            </div>
            <div className="h-4 w-40 rounded bg-[#E3ECFA]" />
          </div>
          <div className="h-28 w-full rounded-2xl bg-[#EBF2FC]" />
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-[#EBF2FC]" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card rounded-3xl p-6 h-80 space-y-4">
            <div className="h-5 w-40 rounded bg-[#CFDFF5]" />
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 rounded-2xl bg-[#EBF2FC]" />
              ))}
            </div>
            <div className="h-16 w-full rounded-2xl bg-[#EBF2FC]" />
          </div>
          <div className="glass-card rounded-3xl p-6 h-80 space-y-4">
            <div className="h-5 w-32 rounded bg-[#CFDFF5]" />
            <div className="h-16 w-full rounded-2xl bg-[#EBF2FC]" />
            <div className="h-12 w-full rounded-xl bg-[#EBF2FC]" />
            <div className="h-14 w-full rounded-2xl bg-[#EBF2FC]" />
          </div>
        </div>
      </div>

      <aside className="lg:col-span-4 sapphire-panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="h-4 w-32 rounded bg-white/20" />
          <div className="py-6 flex flex-col items-center gap-3 border-b border-white/15">
            <div className="w-16 h-16 rounded-2xl bg-white/15" />
            <div className="h-12 w-28 rounded bg-white/25" />
            <div className="h-5 w-28 rounded bg-white/20" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-white/10" />
            ))}
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 rounded-2xl bg-white/10" />
            ))}
          </div>
        </div>
        <div className="h-14 rounded-2xl bg-white/10" />
      </aside>
    </div>
  );
}

interface EmptyStateProps {
  quickCities: string[];
  onSelectCity: (city: string) => void;
  onUseCurrentLocation: () => void;
}

export function WeatherEmptyState({
  quickCities,
  onSelectCity,
  onUseCurrentLocation,
}: EmptyStateProps) {
  return (
    <section className="glass-card rounded-3xl p-10 sm:p-14 flex flex-col items-center text-center max-w-2xl mx-auto my-8">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#DCEAFF] to-[#EEF5FF] border border-[#BFD4F4] text-[#0E3173] flex items-center justify-center mb-5 shadow-xs">
        <Compass className="w-7 h-7" aria-hidden="true" />
      </div>
      <h2 className="font-headline text-2xl font-semibold text-primary text-balance">
        Choose a city for today’s commute brief
      </h2>
      <p className="text-sm sm:text-base text-on-surface-variant mt-2 max-w-md">
        Search for your city above or pick an Indian city below to check current weather, best commute mode, and outfit tips.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
        {quickCities.map((city) => (
          <button
            key={city}
            type="button"
            onClick={() => onSelectCity(city)}
            className="px-4 py-2 rounded-full bg-[#EBF2FC] border border-[#C0D2EC] text-sm font-medium text-primary hover:bg-[#DFEAF9] transition-colors cursor-pointer"
          >
            {city}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onUseCurrentLocation}
        className="mt-6 px-6 py-2.5 rounded-full sapphire-btn-active text-white text-sm font-semibold hover:brightness-110 transition-all cursor-pointer"
      >
        Use current location
      </button>
    </section>
  );
}

interface ErrorStateProps {
  error: ApiErrorPayload;
  attemptedQuery: string;
  onRetry: () => void;
  onSelectFallbackCity: (city: string) => void;
  quickCities: string[];
}

export function WeatherErrorState({
  error,
  attemptedQuery,
  onRetry,
  onSelectFallbackCity,
  quickCities,
}: ErrorStateProps) {
  const isOffline = error.code === 'OFFLINE';
  const Icon = isOffline ? WifiOff : AlertTriangle;
  const heading =
    error.code === 'NOT_FOUND'
      ? `Couldn’t find “${attemptedQuery}”`
      : error.code === 'OFFLINE'
        ? 'You appear to be offline'
        : error.code === 'TIMEOUT'
          ? 'Weather lookup timed out'
          : 'Unable to load today’s weather';

  return (
    <section
      role="alert"
      className="glass-card rounded-3xl p-10 sm:p-12 flex flex-col items-center text-center max-w-2xl mx-auto my-8"
    >
      <div className="w-14 h-14 rounded-2xl bg-error-container text-on-error-container flex items-center justify-center mb-5 shadow-xs">
        <Icon className="w-7 h-7" aria-hidden="true" />
      </div>
      <h2 className="font-headline text-2xl font-semibold text-primary text-balance">
        {heading}
      </h2>
      <p className="text-sm sm:text-base text-on-surface-variant mt-2 max-w-md">
        {error.error} No unverified weather details are shown while this lookup is unavailable.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full sapphire-btn-active text-white text-sm font-semibold hover:brightness-110 transition-all cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Retry lookup
        </button>
        <button
          type="button"
          onClick={() => onSelectFallbackCity('Chennai')}
          className="px-5 py-2.5 rounded-full bg-[#EBF2FC] border border-[#C0D2EC] text-sm font-medium text-primary hover:bg-[#DFEAF9] transition-colors cursor-pointer"
        >
          Load Chennai
        </button>
      </div>

      <div className="mt-8 pt-6 border-t border-[#C7D7EE] w-full">
        <p className="text-xs font-medium text-on-surface-variant mb-3">Quick locations in India</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {quickCities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => onSelectFallbackCity(city)}
              className="px-3.5 py-1.5 rounded-full glass-well text-xs font-medium text-primary hover:bg-[#E3EEFF] transition-colors cursor-pointer"
            >
              {city}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
