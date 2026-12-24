import type { HourlySlot, TemperatureUnit, WeatherResponse } from '../types/weather.ts';

export interface CommuteAssessment {
  statusLabel: string;
  tone: 'success' | 'warning' | 'danger';
  heroPill: string;
  heroSummary: string;
  morningCondition: string;
  morningTone: 'default' | 'warning' | 'success';
  eveningCondition: string;
  eveningTone: 'default' | 'warning' | 'success';
  guidanceNote: string;
  peakRainChance: number;
}

export interface OutfitAssessment {
  uvLabel: string;
  recommendations: Array<{ id: string; icon: 'umbrella' | 'layers' | 'sun' | 'wind' | 'shirt'; text: string }>;
  footwearNote: string;
}

export function formatTemp(c: number, f: number, unit: TemperatureUnit): string {
  return unit === 'C' ? `${Math.round(c)}°C` : `${Math.round(f)}°F`;
}

export function formatWind(kph: number, mph: number, unit: TemperatureUnit): string {
  return unit === 'C' ? `${Math.round(kph)} km/h` : `${Math.round(mph)} mph`;
}

export function formatDistance(km: number, miles: number, unit: TemperatureUnit): string {
  return unit === 'C' ? `${Math.round(km)} km` : `${Math.round(miles)} mi`;
}

export function getGreetingForHour(hour24: number): string {
  if (hour24 < 12) return 'Good morning';
  if (hour24 < 17) return 'Good afternoon';
  return 'Good evening';
}

function summarizeWindow(hours: HourlySlot[]): { text: string; tone: 'default' | 'warning' | 'success'; wet: boolean; windy: boolean; lowVis: boolean } {
  if (!hours.length) {
    return { text: 'Steady conditions', tone: 'default', wet: false, windy: false, lowVis: false };
  }
  const maxRain = hours.reduce((m, h) => Math.max(m, h.chanceOfRain), 0);
  const maxWind = hours.reduce((m, h) => Math.max(m, h.windKph), 0);
  const minVis = hours.reduce((m, h) => Math.min(m, h.visKm), 99);
  const hasStorm = hours.some((h) => h.category === 'storm');
  const hasSnow = hours.some((h) => h.category === 'snow');
  const wet = hasStorm || hasSnow || maxRain >= 45;
  const windy = maxWind >= 32;
  const lowVis = minVis <= 4;

  if (hasStorm) {
    return { text: `Storm risk · ${maxRain}% rain`, tone: 'warning', wet: true, windy, lowVis };
  }
  if (hasSnow) {
    return { text: 'Snow or slick roads', tone: 'warning', wet: true, windy, lowVis };
  }
  if (maxRain >= 60) {
    return { text: `Likely rain · ${maxRain}%`, tone: 'warning', wet: true, windy, lowVis };
  }
  if (maxRain >= 40) {
    return { text: `Possible showers · ${maxRain}%`, tone: 'warning', wet: true, windy, lowVis };
  }
  if (lowVis) {
    return { text: 'Reduced visibility · Misty', tone: 'warning', wet: false, windy, lowVis: true };
  }
  if (windy) {
    return { text: `Breezy · ${maxWind} km/h gusts`, tone: 'warning', wet: false, windy: true, lowVis: false };
  }
  return { text: 'Dry & clear travel', tone: 'success', wet: false, windy: false, lowVis: false };
}

export function buildCommuteAssessment(weather: WeatherResponse): CommuteAssessment {
  const morningHours = weather.today.allHours.filter((h) => h.hour24 >= 7 && h.hour24 <= 9);
  const eveningHours = weather.today.allHours.filter((h) => h.hour24 >= 17 && h.hour24 <= 19);

  const morning = summarizeWindow(morningHours);
  const evening = summarizeWindow(eveningHours);
  const peakRainChance = weather.today.allHours.reduce((m, h) => Math.max(m, h.chanceOfRain), weather.today.dailyChanceOfRain);
  const hasStormNow = weather.current.category === 'storm';

  let statusLabel = 'Clear commute';
  let tone: CommuteAssessment['tone'] = 'success';
  let heroPill = 'Smooth travel conditions today';
  let guidanceNote = 'Good visibility and dry pavement expected across regular commute windows. Walking and cycling are comfortable.';

  if (hasStormNow || weather.today.allHours.some((h) => h.category === 'storm')) {
    statusLabel = 'Storm alert';
    tone = 'danger';
    heroPill = 'Allow +15 min for heavy rain';
    guidanceNote = 'Plan covered transit or ride-share options during storm bands and leave extra braking distance on open roads.';
  } else if (morning.wet && evening.wet) {
    statusLabel = 'Wet all day';
    tone = 'warning';
    heroPill = 'Allow +10 min for wet roads';
    guidanceNote = 'Expect damp roads for both morning and evening trips. Covered transit or cautious driving is advised.';
  } else if (morning.wet && !evening.wet) {
    statusLabel = 'Wet morning';
    tone = 'warning';
    heroPill = 'Allow +10 min this morning';
    guidanceNote = 'Transit or covered routes are preferable this morning; travel conditions ease for the evening return.';
  } else if (!morning.wet && evening.wet) {
    statusLabel = 'Wet evening';
    tone = 'warning';
    heroPill = 'Pack rain gear for evening';
    guidanceNote = 'Morning travel looks straightforward, with higher rain risk for the evening return trip.';
  } else if (weather.current.visKm <= 4 || morning.lowVis || evening.lowVis) {
    statusLabel = 'Low visibility';
    tone = 'warning';
    heroPill = 'Allow extra time in haze or mist';
    guidanceNote = 'Reduced visibility during part of the day. Use lights when cycling or driving and check transit timing.';
  } else if (weather.current.windKph >= 30 || morning.windy || evening.windy) {
    statusLabel = 'Breezy travel';
    tone = 'warning';
    heroPill = 'Expect crosswinds on open routes';
    guidanceNote = 'Steady gusts may affect cycling and exposed bridges; keep extra margin for outdoor crossings.';
  }

  let heroSummary: string;
  if (morning.wet && !evening.wet) {
    heroSummary = 'Morning rain easing later today; drier evening return.';
  } else if (!morning.wet && evening.wet) {
    heroSummary = 'Dry start to the day with possible showers toward evening.';
  } else if (morning.wet && evening.wet) {
    heroSummary = `${weather.today.conditionText} through the day; keep rain cover close.`;
  } else if (weather.current.tempC >= 30) {
    heroSummary = `${weather.today.conditionText} and warm through midday; lighter breeze after sunset.`;
  } else if (weather.current.tempC <= 8) {
    heroSummary = `Crisp ${weather.today.conditionText.toLowerCase()} conditions today; chilly start and cool evening.`;
  } else {
    heroSummary = `${weather.today.conditionText} through today with comfortable travel windows.`;
  }

  return {
    statusLabel,
    tone,
    heroPill,
    heroSummary,
    morningCondition: morning.text,
    morningTone: morning.tone,
    eveningCondition: evening.text,
    eveningTone: evening.tone,
    guidanceNote,
    peakRainChance,
  };
}

export function getUvLabel(uv: number): string {
  if (uv <= 2) return `${uv} Low`;
  if (uv <= 5) return `${uv} Mod`;
  if (uv <= 7) return `${uv} High`;
  if (uv <= 10) return `${uv} Very High`;
  return `${uv} Extreme`;
}

export function buildOutfitAssessment(weather: WeatherResponse): OutfitAssessment {
  const high = weather.today.highC;
  const low = weather.today.lowC;
  const feels = weather.current.feelsLikeC;
  const rainChance = weather.today.dailyChanceOfRain;
  const wind = weather.current.windKph;
  const uv = weather.today.uv;
  const humidity = weather.current.humidity;
  const swing = high - low;

  const recommendations: OutfitAssessment['recommendations'] = [];

  if (feels >= 27) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      text: 'Lightweight breathable cotton or linen to stay cool in heat',
    });
  } else if (feels >= 19) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      text: 'Light shirt or tee with an optional thin overshirt indoors',
    });
  } else if (feels >= 12) {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      text: 'Breathable mid-weight knit or light jacket for cool air',
    });
  } else if (feels >= 4) {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      text: 'Warm sweater paired with an insulated jacket or coat',
    });
  } else {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      text: 'Thermal base layer, heavy coat, scarf, and gloves recommended',
    });
  }

  if (rainChance >= 40 || weather.current.category === 'rain' || weather.current.category === 'storm') {
    recommendations.push({
      id: 'rain',
      icon: 'umbrella',
      text: 'Waterproof outer shell or compact umbrella for commute windows',
    });
  } else if (uv >= 6) {
    recommendations.push({
      id: 'uv',
      icon: 'sun',
      text: 'Sunglasses, cap, and sunscreen for peak afternoon sun',
    });
  } else if (wind >= 26) {
    recommendations.push({
      id: 'wind',
      icon: 'wind',
      text: 'Wind-resistant outer layer to cut gusts on open streets',
    });
  } else if (swing >= 8) {
    recommendations.push({
      id: 'swing',
      icon: 'layers',
      text: 'Removable extra layer for the temperature shift into evening',
    });
  } else {
    recommendations.push({
      id: 'uv',
      icon: 'sun',
      text: humidity >= 70 ? 'Moisture-wicking fabrics help with humid air today' : 'Comfortable everyday layers work well all day',
    });
  }

  let footwearNote: string;
  if (weather.current.category === 'snow') {
    footwearNote = 'Grip-sole waterproof boots recommended for slippery or slushy pavements.';
  } else if (rainChance >= 40 || weather.current.category === 'rain' || weather.current.category === 'storm') {
    footwearNote = 'Closed-toe water-resistant shoes advised to handle wet sidewalks and crossings.';
  } else if (feels >= 28 && humidity >= 65) {
    footwearNote = 'Breathable shoes and light socks keep commutes comfortable in warm humidity.';
  } else if (low <= 8) {
    footwearNote = 'Closed shoes with warmer socks recommended for the cooler early morning start.';
  } else {
    footwearNote = 'Standard walking shoes or sneakers suit today’s dry ground conditions.';
  }

  return {
    uvLabel: getUvLabel(uv),
    recommendations,
    footwearNote,
  };
}
