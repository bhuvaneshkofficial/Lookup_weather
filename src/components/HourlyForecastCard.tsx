import { useMemo, useState } from 'react';
import { Droplets, Wind } from 'lucide-react';
import type { HourlySlot, TemperatureUnit } from '../types/weather.ts';
import { formatTemp, formatWind } from '../utils/weatherAdvice.ts';
import { WeatherIcon } from './WeatherIcon.tsx';

interface HourlyForecastCardProps {
  hourly: HourlySlot[];
  currentHour24: number;
  unit: TemperatureUnit;
  sunrise: string;
  sunset: string;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function HourlyForecastCard({
  hourly,
  currentHour24,
  unit,
  sunrise,
  sunset,
}: HourlyForecastCardProps) {
  const nearestIndex = useMemo(() => {
    if (!hourly.length) return 0;
    let bestIdx = 0;
    let bestDiff = Infinity;
    hourly.forEach((slot, idx) => {
      const diff = Math.abs(slot.hour24 - currentHour24);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [hourly, currentHour24]);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const activeIdx = selectedIndex !== null && selectedIndex < hourly.length ? selectedIndex : nearestIndex;
  const activeSlot = hourly[activeIdx];

  const chart = useMemo(() => {
    const width = 680;
    const height = 122;
    const padX = 56;
    const padTop = 30;
    const padBottom = 20;

    const temps = hourly.map((h) => (unit === 'C' ? h.tempC : h.tempF));
    const minVal = Math.min(...temps);
    const maxVal = Math.max(...temps);
    const range = Math.max(maxVal - minVal, 2);

    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;

    const points = hourly.map((slot, idx) => {
      const val = unit === 'C' ? slot.tempC : slot.tempF;
      const x = hourly.length > 1 ? padX + (usableW * idx) / (hourly.length - 1) : width / 2;
      const y = padTop + usableH - ((val - minVal) / range) * usableH;
      return { x, y, val, slot };
    });

    const linePath = buildSmoothPath(points);
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x} ${height - 6} L ${points[0].x} ${height - 6} Z`
        : '';

    return { width, height, points, linePath, areaPath };
  }, [hourly, unit]);

  return (
    <article className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col gap-4 sm:gap-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2 sm:gap-3">
        <div>
          <h3 className="font-headline text-xl font-semibold text-primary tracking-tight">
            Today’s hourly forecast
          </h3>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Temperature trend and rain chance for today
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-on-surface-variant tabular-nums">
          <span>Today · 7 AM – 9 PM</span>
          <span aria-hidden="true" className="text-[#9CB7E6]">·</span>
          <span>Sunrise {sunrise}</span>
          <span aria-hidden="true" className="text-[#9CB7E6]">·</span>
          <span>Sunset {sunset}</span>
        </div>
      </header>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="w-full min-w-[420px] h-28"
          role="img"
          aria-label="Today's hourly temperature curve"
        >
          <defs>
            <linearGradient id="lookupTempFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
              <stop offset="65%" stopColor="#60A5FA" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="lookupLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0E2F73" />
              <stop offset="50%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>

          <line x1="20" y1="30" x2="660" y2="30" stroke="#DCE8FC" strokeDasharray="4 5" strokeWidth="1" />
          <line x1="20" y1="65" x2="660" y2="65" stroke="#DCE8FC" strokeDasharray="4 5" strokeWidth="1" />
          <line x1="20" y1="100" x2="660" y2="100" stroke="#DCE8FC" strokeDasharray="4 5" strokeWidth="1" />

          {chart.areaPath && <path d={chart.areaPath} fill="url(#lookupTempFill)" />}
          {chart.linePath && (
            <path
              d={chart.linePath}
              fill="none"
              stroke="url(#lookupLineGrad)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {chart.points.map((pt, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <g
                key={pt.slot.timeEpoch}
                className="cursor-pointer"
                onClick={() => setSelectedIndex(idx)}
              >
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={10}
                    fill="#3B82F6"
                    fillOpacity="0.18"
                  />
                )}
                <text
                  x={pt.x}
                  y={Math.max(pt.y - 12, 13)}
                  textAnchor="middle"
                  fill={isSelected ? '#0B2559' : '#4A5F82'}
                  fontSize="12"
                  fontFamily="Source Code Pro, monospace"
                  fontWeight={isSelected ? '600' : '500'}
                >
                  {pt.val}°
                </text>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5.5 : 4}
                  fill={isSelected ? '#123A82' : '#2563EB'}
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5">
        {hourly.map((slot, idx) => {
          const isSelected = idx === activeIdx;
          const isNow = idx === nearestIndex;
          return (
            <button
              key={slot.timeEpoch}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={isSelected}
              className={`min-h-[44px] rounded-2xl p-2.5 sm:p-3 flex flex-col items-center gap-1.5 text-center transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'sapphire-btn-active text-white -translate-y-0.5'
                  : 'glass-well text-on-surface hover:bg-[#E7F1FF] hover:border-[#BFD7FA]'
              }`}
            >
              <span
                className={`font-mono text-[11px] sm:text-xs tabular-nums whitespace-nowrap ${
                  isSelected ? 'text-[#DCE9FF]' : 'text-on-surface-variant'
                }`}
              >
                {isNow ? `Now · ${slot.timeLabel}` : slot.timeLabel}
              </span>
              <WeatherIcon
                category={slot.category}
                isDay={slot.isDay}
                className={`w-5 h-5 ${
                  isSelected
                    ? 'text-white'
                    : slot.category === 'rain' || slot.category === 'storm'
                      ? 'text-[#2563EB]'
                      : slot.category === 'clear'
                        ? 'text-[#1D4ED8]'
                        : 'text-[#4B6B9E]'
                }`}
              />
              <span className="font-headline text-base font-semibold tabular-nums">
                {formatTemp(slot.tempC, slot.tempF, unit)}
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  isSelected ? 'text-[#DCE9FF]' : 'text-on-surface-variant'
                }`}
              >
                {slot.chanceOfRain}% rain
              </span>
            </button>
          );
        })}
      </div>

      {activeSlot && (
        <div className="pt-3.5 border-t border-[#DCE8FC] flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-on-surface">
            <span className="font-semibold text-primary tabular-nums">{activeSlot.timeLabel}</span>
            <span aria-hidden="true" className="text-[#9CB7E6]">·</span>
            <span>{activeSlot.conditionText}</span>
            <span aria-hidden="true" className="text-[#9CB7E6]">·</span>
            <span className="text-on-surface-variant tabular-nums">
              Feels like {formatTemp(activeSlot.feelsLikeC, activeSlot.feelsLikeF, unit)}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              {activeSlot.chanceOfRain}% ({activeSlot.precipMm} mm)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wind className="w-3.5 h-3.5 text-[#3B6CB8]" aria-hidden="true" />
              {formatWind(activeSlot.windKph, activeSlot.windMph, unit)} {activeSlot.windDir}
            </span>
          </div>
        </div>
      )}
    </article>
  );
}
