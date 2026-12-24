import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import type { WeatherCategory } from '../types/weather.ts';

interface WeatherIconProps {
  category: WeatherCategory;
  isDay?: boolean;
  className?: string;
}

export function WeatherIcon({ category, isDay = true, className = 'w-6 h-6' }: WeatherIconProps) {
  switch (category) {
    case 'clear':
      return isDay ? <Sun className={className} aria-hidden="true" /> : <Moon className={className} aria-hidden="true" />;
    case 'partly_cloudy':
      return isDay ? (
        <CloudSun className={className} aria-hidden="true" />
      ) : (
        <CloudMoon className={className} aria-hidden="true" />
      );
    case 'cloudy':
      return <Cloud className={className} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={className} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={className} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={className} aria-hidden="true" />;
    default:
      return isDay ? <Sun className={className} aria-hidden="true" /> : <Moon className={className} aria-hidden="true" />;
  }
}

export function getHeroBackdropPath(category: WeatherCategory, isDay: boolean): string {
  if (!isDay) {
    return '/src/assets/images/hero_evening_night_1798091706858.jpg';
  }
  switch (category) {
    case 'rain':
    case 'storm':
    case 'snow':
      return '/src/assets/images/hero_rain_morning_1798091703594.jpg';
    case 'partly_cloudy':
    case 'cloudy':
    case 'fog':
      return '/src/assets/images/hero_partly_cloudy_1798091705864.jpg';
    case 'clear':
    default:
      return '/src/assets/images/hero_clear_day_1798091704660.jpg';
  }
}
