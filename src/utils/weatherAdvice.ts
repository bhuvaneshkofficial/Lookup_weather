import type { HourlySlot, TemperatureUnit, WeatherResponse } from '../types/weather.ts';
import { getPlaceContext, type PlaceContext } from './placeContext.ts';

export type CommuteModeId = 'train' | 'bus' | 'car' | 'bike';
export type CommuteRating = 'Best' | 'Good' | 'Caution' | 'Avoid' | 'No rail' | 'Toy train' | 'No cars';

export interface CommuteModeAdvice {
  id: CommuteModeId;
  label: string;
  rating: CommuteRating;
  tone: 'success' | 'info' | 'warning' | 'danger' | 'muted';
  reason: string;
  recommended: boolean;
  available: boolean;
}

export interface CommuteAssessment {
  statusLabel: string;
  tone: 'success' | 'warning' | 'danger';
  heroPill: string;
  heroSummary: string;
  morningCondition: string;
  morningPassed: boolean;
  morningTone: 'default' | 'warning' | 'success';
  eveningCondition: string;
  eveningPassed: boolean;
  eveningTone: 'default' | 'warning' | 'success';
  guidanceNote: string;
  peakRainChance: number;
  peakRainHourLabel: string;
  dailyRainChance: number;
  bestMode: CommuteModeAdvice;
  modes: CommuteModeAdvice[];
  placeContext: PlaceContext;
  railNotice?: string;
}

export interface OutfitAssessment {
  currentUvLabel: string;
  peakUvLabel: string;
  recommendations: Array<{
    id: string;
    icon: 'umbrella' | 'layers' | 'sun' | 'wind' | 'shirt' | 'haze' | 'moon';
    title: string;
    text: string;
  }>;
  footwearNote: string;
  hillNote?: string;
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

export function getUvShortLabel(uv: number): string {
  if (uv <= 2) return `${uv} Low`;
  if (uv <= 5) return `${uv} Mod`;
  if (uv <= 7) return `${uv} High`;
  if (uv <= 10) return `${uv} Very High`;
  return `${uv} Extreme`;
}

function summarizeWindow(
  hours: HourlySlot[],
  unit: TemperatureUnit,
  place: PlaceContext
): { text: string; tone: 'default' | 'warning' | 'success'; wet: boolean; windy: boolean; lowVis: boolean; hazy: boolean } {
  if (!hours.length) {
    return { text: 'Steady conditions', tone: 'default', wet: false, windy: false, lowVis: false, hazy: false };
  }
  const maxRain = hours.reduce((m, h) => Math.max(m, h.chanceOfRain), 0);
  const maxWindKph = hours.reduce((m, h) => Math.max(m, h.windKph), 0);
  const maxWindMph = hours.reduce((m, h) => Math.max(m, h.windMph), 0);
  const minVis = hours.reduce((m, h) => Math.min(m, h.visKm), 99);
  const minTempC = hours.reduce((m, h) => Math.min(m, h.tempC), 99);
  const hasStorm = hours.some((h) => h.category === 'storm');
  const hasSnow = hours.some((h) => h.category === 'snow');
  const hazy = hours.some((h) => {
    const t = h.conditionText.toLowerCase();
    return t.includes('haze') || t.includes('smoke') || t.includes('dust') || t.includes('fog') || t.includes('mist');
  });
  const wet = hasStorm || hasSnow || maxRain >= 45;
  const windy = maxWindKph >= (place.isGhatRoads ? 22 : 30);
  const lowVis = minVis <= (place.isGhatRoads ? 5 : 4);

  if (hasStorm) {
    return {
      text: place.isGhatRoads ? `Storm · avoid ghats (${maxRain}%)` : `Storm risk · ${maxRain}% rain`,
      tone: 'warning',
      wet: true,
      windy,
      lowVis,
      hazy,
    };
  }
  if (hasSnow) {
    return { text: 'Snow or slick roads', tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (maxRain >= 60) {
    return {
      text: place.isGhatRoads ? `Wet ghat bends · ${maxRain}%` : `Likely rain · ${maxRain}%`,
      tone: 'warning',
      wet: true,
      windy,
      lowVis,
      hazy,
    };
  }
  if (maxRain >= 40) {
    return { text: `Possible showers · ${maxRain}%`, tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (lowVis) {
    return {
      text: place.isHillStation ? 'Misty hills · low visibility' : 'Low visibility · Mist/fog',
      tone: 'warning',
      wet: false,
      windy,
      lowVis: true,
      hazy,
    };
  }
  if (hazy) {
    return {
      text: place.isHillStation ? 'Misty / hazy air · cool' : 'Hazy air · Dry roads',
      tone: 'default',
      wet: false,
      windy,
      lowVis,
      hazy: true,
    };
  }
  if (windy) {
    return {
      text: place.isHillStation
        ? `Chilly gusts · ${formatWind(maxWindKph, maxWindMph, unit)}`
        : `Breezy · ${formatWind(maxWindKph, maxWindMph, unit)}`,
      tone: 'warning',
      wet: false,
      windy: true,
      lowVis: false,
      hazy,
    };
  }
  if (place.isHillStation && minTempC <= 15) {
    return { text: 'Crisp & chilly hill travel', tone: 'default', wet: false, windy: false, lowVis: false, hazy };
  }
  return { text: 'Dry & clear travel', tone: 'success', wet: false, windy: false, lowVis: false, hazy };
}

function scoreToRating(score: number): { rating: CommuteRating; tone: CommuteModeAdvice['tone'] } {
  if (score >= 85) return { rating: 'Best', tone: 'success' };
  if (score >= 65) return { rating: 'Good', tone: 'info' };
  if (score >= 42) return { rating: 'Caution', tone: 'warning' };
  return { rating: 'Avoid', tone: 'danger' };
}

function buildModes(
  weather: WeatherResponse,
  unit: TemperatureUnit,
  place: PlaceContext
): { modes: CommuteModeAdvice[]; bestMode: CommuteModeAdvice } {
  const { current, today } = weather;
  const lowerCond = current.conditionText.toLowerCase();
  const isStorm = current.category === 'storm' || today.allHours.some((h) => h.category === 'storm');
  const isRainingNow = current.category === 'rain' || current.precipMm >= 0.2;
  const rainRisk = Math.max(today.dailyChanceOfRain, isRainingNow ? 70 : 0);
  const isHazy =
    lowerCond.includes('haze') ||
    lowerCond.includes('smoke') ||
    lowerCond.includes('dust') ||
    lowerCond.includes('sand');
  const isMistFog =
    current.category === 'fog' ||
    lowerCond.includes('mist') ||
    lowerCond.includes('fog');
  const isLowVis = current.visKm <= (place.isGhatRoads ? 5 : 4);
  const isModVis = current.visKm <= 6;
  const isWindy = current.windKph >= (place.isGhatRoads ? 20 : 25) || current.gustKph >= 32;
  const isStrongWind = current.windKph >= (place.isGhatRoads ? 28 : 35) || current.gustKph >= 45;
  const isHot = current.feelsLikeC >= 34;
  const isWarm = current.feelsLikeC >= 29;
  const isVeryHumid = current.humidity >= 80;
  const isChillyHill = place.isHillStation && current.feelsLikeC - place.chillOffsetC <= 13;
  const windLabel = formatWind(current.windKph, current.windMph, unit);
  const visLabel = formatDistance(current.visKm, current.visMiles, unit);

  // Train / Metro (honestly reflects real rail access)
  let trainScore = 88;
  let trainReason = 'Weather-safe & smooth ride';
  let trainAvailable = true;
  let trainOverrideRating: CommuteRating | undefined;

  if (place.railAccess === 'none') {
    trainAvailable = false;
    trainScore = -1;
    trainOverrideRating = 'No rail';
    trainReason = place.nearestStation
      ? `No station · Nearest: ${place.nearestStation}`
      : 'No local railway station';
  } else if (place.railAccess === 'heritage') {
    trainAvailable = false;
    trainScore = -1;
    trainOverrideRating = 'Toy train';
    trainReason = place.nearestStation
      ? `Heritage rail only · Hub: ${place.nearestStation}`
      : 'Heritage toy train only · Road faster';
  } else if (place.railAccess === 'limited') {
    trainScore = 52;
    trainReason = place.nearestStation
      ? `Limited trains · Hub: ${place.nearestStation}`
      : 'Sparse train frequency today';
  } else if (isStorm) {
    trainScore = 92;
    trainReason = 'Safest pick in heavy rain';
  } else if (isRainingNow || rainRisk >= 60) {
    trainScore = 94;
    trainReason = 'Avoids wet roads & splashes';
  } else if (isLowVis || isHazy) {
    trainScore = 92;
    trainReason = 'Enclosed · unaffected by haze';
  } else if (isHot) {
    trainScore = 90;
    trainReason = 'Cool shelter from peak heat';
  } else if (!isRainingNow && rainRisk < 25 && current.feelsLikeC >= 18 && current.feelsLikeC <= 28) {
    trainScore = 86;
    trainReason = 'Fast & reliable all day';
  }

  // Car / Cab (also respects car-free hill towns like Matheran)
  let carScore = place.isHillStation ? 90 : 84;
  let carReason = place.isHillStation
    ? 'Warm cabin · safer on hill bends'
    : 'Comfortable & weather-shielded';
  let carAvailable = true;
  let carOverrideRating: CommuteRating | undefined;

  if (place.noPrivateCars) {
    carAvailable = false;
    carScore = -1;
    carOverrideRating = 'No cars';
    carReason = 'Car-free town · Park at entry';
  } else if (isStorm) {
    carScore = place.isGhatRoads ? 76 : 70;
    carReason = place.isGhatRoads
      ? 'Enclosed · drive slowly on ghats'
      : 'Covered, allow extra traffic time';
  } else if (isRainingNow || rainRisk >= 60) {
    carScore = place.isHillStation ? 88 : 78;
    carReason = place.isGhatRoads
      ? 'Dry cabin · watch slick hairpin bends'
      : 'Dry cabin · watch slick roads';
  } else if (isLowVis || (place.isHillStation && isMistFog)) {
    carScore = place.isGhatRoads ? 84 : 68;
    carReason = `Use fog lights · ${visLabel} vis`;
  } else if (isHazy) {
    carScore = 84;
    carReason = 'AC cabin filters hazy air';
  } else if (isChillyHill) {
    carScore = 92;
    carReason = 'Best shelter from hill chill';
  } else if (isHot) {
    carScore = 88;
    carReason = 'Best shelter from heat';
  }

  // Bus / Shared Hill Transit
  let busScore = place.isHillStation ? 82 : 79;
  let busReason = place.isHillStation
    ? 'Regular hill bus routes available'
    : 'Reliable covered commute';
  if (place.noPrivateCars) {
    busScore = 86;
    busReason = 'Shuttle & local transport from gate';
  } else if (isStorm) {
    busScore = 62;
    busReason = place.isGhatRoads
      ? 'Slower ghat run · possible delays'
      : 'Possible delays & wet stops';
  } else if (isRainingNow || rainRisk >= 60) {
    busScore = place.isHillStation ? 76 : 70;
    busReason = place.isHillStation
      ? 'Covered · carry umbrella at stops'
      : 'Carry umbrella to bus stop';
  } else if (isLowVis || (place.isHillStation && isMistFog)) {
    busScore = 72;
    busReason = `Slower hill pace · ${visLabel} vis`;
  } else if (isHazy) {
    busScore = 74;
    busReason = 'OK · wear mask at open stops';
  } else if (isChillyHill) {
    busScore = 80;
    busReason = 'Covered · wear warm jacket at stops';
  } else if (isHot && isVeryHumid) {
    busScore = 72;
    busReason = 'Warm wait at open stops';
  }

  // Bike / Two-Wheeler (extra caution on mountain ghat roads)
  let bikeScore = place.isHillStation ? 72 : 89;
  let bikeReason = place.isHillStation
    ? 'Dry bends · pack gloves & layer'
    : 'Dry roads & clear visibility';
  if (place.noPrivateCars) {
    bikeScore = 30;
    bikeReason = 'Restricted inside car-free zone';
  } else if (isStorm) {
    bikeScore = 18;
    bikeReason = place.isGhatRoads
      ? 'Unsafe · lightning & slick ghats'
      : 'Unsafe · lightning & slick roads';
  } else if (isRainingNow || rainRisk >= 65) {
    bikeScore = place.isGhatRoads ? 26 : 38;
    bikeReason = place.isGhatRoads
      ? `Slick ghat bends · ${rainRisk}% rain`
      : `Wet roads · ${rainRisk}% rain risk`;
  } else if (rainRisk >= 40) {
    bikeScore = place.isGhatRoads ? 44 : 56;
    bikeReason = place.isGhatRoads
      ? `Damp hill roads (${rainRisk}%) · caution`
      : `Showers likely (${rainRisk}%) · gear up`;
  } else if (isStrongWind) {
    bikeScore = place.isGhatRoads ? 36 : 44;
    bikeReason = `Strong gusts (${windLabel})`;
  } else if (isLowVis) {
    bikeScore = place.isGhatRoads ? 34 : 40;
    bikeReason = place.isGhatRoads
      ? `Foggy ghats (${visLabel}) · avoid bike`
      : `Low vis (${visLabel}) · ride slow`;
  } else if (place.isHillStation && isMistFog) {
    bikeScore = 50;
    bikeReason = 'Misty hill bends · ride cautiously';
  } else if (isHazy) {
    bikeScore = 58;
    bikeReason = 'Smoky haze · wear a mask';
  } else if (isModVis) {
    bikeScore = place.isGhatRoads ? 58 : 64;
    bikeReason = `Fair vis (${visLabel}) · stay alert`;
  } else if (isWindy) {
    bikeScore = place.isGhatRoads ? 56 : 68;
    bikeReason = place.isHillStation
      ? `Chilly crosswinds near ${windLabel}`
      : `Crosswinds near ${windLabel}`;
  } else if (isChillyHill) {
    bikeScore = 58;
    bikeReason = 'Cold hill wind-chill · heavy jacket';
  } else if (isHot) {
    bikeScore = 54;
    bikeReason = `Very warm · feels ${formatTemp(current.feelsLikeC, current.feelsLikeF, unit)}`;
  } else if (isWarm && isVeryHumid) {
    bikeScore = 72;
    bikeReason = 'Dry but humid ride';
  }

  const rawList: Array<{
    id: CommuteModeId;
    label: string;
    score: number;
    reason: string;
    available: boolean;
    overrideRating?: CommuteRating;
  }> = [
    { id: 'train', label: 'Train', score: trainScore, reason: trainReason, available: trainAvailable, overrideRating: trainOverrideRating },
    { id: 'bus', label: 'Bus', score: busScore, reason: busReason, available: true },
    { id: 'car', label: 'Car', score: carScore, reason: carReason, available: carAvailable, overrideRating: carOverrideRating },
    { id: 'bike', label: 'Bike', score: bikeScore, reason: bikeReason, available: true },
  ];

  const availableModes = rawList.filter((m) => m.available);
  const topScore = availableModes.length ? Math.max(...availableModes.map((m) => m.score)) : 0;
  const bestId = availableModes.find((m) => m.score === topScore)?.id ?? 'bus';

  const modes: CommuteModeAdvice[] = rawList.map((item) => {
    if (!item.available) {
      return {
        id: item.id,
        label: item.label,
        rating: item.overrideRating ?? 'No rail',
        tone: 'muted',
        reason: item.reason,
        recommended: false,
        available: false,
      };
    }
    const { rating, tone } = scoreToRating(item.score);
    const isBest = item.id === bestId;
    return {
      id: item.id,
      label: item.label,
      rating: isBest && item.score >= 70 ? 'Best' : rating === 'Best' ? 'Good' : rating,
      tone: isBest && item.score >= 70 ? 'success' : tone === 'success' ? 'info' : tone,
      reason: item.reason,
      recommended: isBest,
      available: true,
    };
  });

  const bestMode = modes.find((m) => m.recommended) ?? modes.find((m) => m.available) ?? modes[0];
  return { modes, bestMode };
}

export function buildCommuteAssessment(weather: WeatherResponse, unit: TemperatureUnit): CommuteAssessment {
  const place = getPlaceContext(weather.location.name, weather.location.region);
  const morningHours = weather.today.allHours.filter((h) => h.hour24 >= 7 && h.hour24 <= 9);
  const eveningHours = weather.today.allHours.filter((h) => h.hour24 >= 17 && h.hour24 <= 19);

  const morning = summarizeWindow(morningHours, unit, place);
  const evening = summarizeWindow(eveningHours, unit, place);

  let peakSlot = weather.today.allHours[0];
  for (const h of weather.today.allHours) {
    if (!peakSlot || h.chanceOfRain > peakSlot.chanceOfRain) {
      peakSlot = h;
    }
  }
  const peakRainChance = peakSlot ? peakSlot.chanceOfRain : weather.today.dailyChanceOfRain;
  const peakRainHourLabel = peakSlot ? peakSlot.timeLabel : 'today';
  const dailyRainChance = weather.today.dailyChanceOfRain;

  const { modes, bestMode } = buildModes(weather, unit, place);
  const hasStormNow = weather.current.category === 'storm';
  const lowerCond = weather.current.conditionText.toLowerCase();
  const isHazyNow = lowerCond.includes('haze') || lowerCond.includes('smoke') || lowerCond.includes('dust');
  const isMistNow =
    weather.current.category === 'fog' ||
    lowerCond.includes('mist') ||
    lowerCond.includes('fog');

  const noDirectRail = place.railAccess === 'none';
  const heritageRailOnly = place.railAccess === 'heritage';
  const railNotice = noDirectRail
    ? place.nearestStation
      ? `No railway station here · Nearest: ${place.nearestStation}`
      : 'No direct railway station here · Road transit only'
    : heritageRailOnly
      ? place.nearestStation
        ? `Toy train only · Main rail hub: ${place.nearestStation}`
        : 'Heritage toy train only · Road transit recommended'
      : place.railAccess === 'limited' && place.nearestStation
        ? `Limited rail access · Main hub: ${place.nearestStation}`
        : undefined;

  let statusLabel = place.isHillStation ? 'Cool hill travel' : 'Clear commute';
  let tone: CommuteAssessment['tone'] = 'success';
  let heroPill = place.noPrivateCars
    ? `Car-free · Take ${bestMode.label}`
    : noDirectRail
      ? `No rail · Take ${bestMode.label}`
      : heritageRailOnly
        ? `Take ${bestMode.label} · Road faster`
        : `Take ${bestMode.label} · Smooth roads`;
  let guidanceNote = noDirectRail
    ? `No passenger railway station in ${place.canonicalName ?? weather.location.name}${place.nearestStation ? ` (nearest: ${place.nearestStation})` : ''}. ${bestMode.label} or bus is the most practical option today.`
    : heritageRailOnly
      ? `Only the heritage toy train runs here${place.nearestStation ? ` (main hub: ${place.nearestStation})` : ''}. For everyday travel, ${bestMode.label} is faster and more practical.`
      : place.isHillStation
        ? `Winding hill roads stay cooler and damper than the plains. ${bestMode.label} offers the most comfortable ride right now.`
        : `Overall good road conditions today. ${bestMode.label} is the easiest pick right now.`;

  if (hasStormNow || weather.today.allHours.some((h) => h.category === 'storm')) {
    statusLabel = 'Storm alert';
    tone = 'danger';
    heroPill = `Prefer ${bestMode.label} · Allow +15 min`;
    guidanceNote = place.isGhatRoads
      ? `Avoid exposed two-wheeler trips on steep ghat bends during storm bands. ${bestMode.label} is safest${railNotice ? ` (${railNotice})` : ''}.`
      : `Avoid exposed two-wheeler trips during storm bands. ${bestMode.label} offers the safest covered commute.`;
  } else if (weather.current.category === 'rain' || (morning.wet && evening.wet) || dailyRainChance >= 65) {
    statusLabel = place.isGhatRoads ? 'Wet ghat roads' : 'Wet commute';
    tone = 'warning';
    heroPill = noDirectRail
      ? `No rail · Prefer ${bestMode.label}`
      : `Prefer ${bestMode.label} · Wet roads`;
    guidanceNote = `Rain risk stays elevated (${dailyRainChance}% today, peak ${peakRainChance}% around ${peakRainHourLabel}). ${place.isGhatRoads ? `Hill bends can get slippery — ` : ''}${bestMode.label} avoids wet roads.${noDirectRail && place.nearestStation ? ` Nearest rail: ${place.nearestStation}.` : ''}`;
  } else if (morning.wet && !evening.wet) {
    statusLabel = 'Wet morning';
    tone = 'warning';
    heroPill = `Prefer ${bestMode.label} · Drier evening`;
    guidanceNote = `Morning roads may be damp, easing later for the evening return. Take ${bestMode.label} or carry rain gear.${noDirectRail && place.nearestStation ? ` No train station here (${place.nearestStation}).` : ''}`;
  } else if (!morning.wet && evening.wet) {
    statusLabel = 'Wet evening';
    tone = 'warning';
    heroPill = `Rain later · Take ${bestMode.label}`;
    guidanceNote = `Dry start expected with showers building later (${peakRainChance}% near ${peakRainHourLabel}). Plan covered road transit like ${bestMode.label} for return.`;
  } else if (weather.current.visKm <= (place.isGhatRoads ? 5 : 4) || morning.lowVis || evening.lowVis) {
    statusLabel = place.isHillStation ? 'Misty ghats' : 'Low visibility';
    tone = 'warning';
    heroPill = `Low visibility · Take ${bestMode.label}`;
    guidanceNote = `Reduced visibility (${formatDistance(weather.current.visKm, weather.current.visMiles, unit)})${place.isGhatRoads ? ' along misty hill bends' : ''}. ${bestMode.label} is safer than biking.${noDirectRail && place.nearestStation ? ` Nearest train: ${place.nearestStation}.` : ''}`;
  } else if (place.isHillStation && isMistNow) {
    statusLabel = 'Misty hills';
    tone = 'warning';
    heroPill = `Mist · Take ${bestMode.label}`;
    guidanceNote = `Passing hill mist can lower bend visibility quickly. ${bestMode.label} is warmer and safer than open two-wheelers.${noDirectRail && place.nearestStation ? ` Nearest rail: ${place.nearestStation}.` : ''}`;
  } else if (isHazyNow) {
    statusLabel = 'Hazy air';
    tone = 'warning';
    heroPill = `Prefer ${bestMode.label} · Hazy skies`;
    guidanceNote = `Dry roads, though smoky haze is reported. Enclosed options like ${bestMode.label} are more comfortable; mask up if biking.`;
  } else if (weather.current.windKph >= (place.isGhatRoads ? 22 : 30) || morning.windy || evening.windy) {
    statusLabel = 'Breezy travel';
    tone = 'warning';
    heroPill = `Crosswinds · Take ${bestMode.label}`;
    guidanceNote = `${place.isHillStation ? 'Chilly mountain gusts' : 'Steady winds'} can affect bikes on open stretches and bends; ${bestMode.label} offers better stability.`;
  }

  let heroSummary: string;
  if (morning.wet && !evening.wet) {
    heroSummary = 'Wet morning easing later today; drier return commute.';
  } else if (!morning.wet && evening.wet) {
    heroSummary = 'Dry morning ahead with showers developing by evening.';
  } else if (weather.current.category === 'rain' || dailyRainChance >= 65) {
    heroSummary = place.isGhatRoads
      ? `${weather.current.conditionText} on hill roads; covered travel advised.`
      : `${weather.current.conditionText} with wet-road risk today; covered travel advised.`;
  } else if (place.isHillStation) {
    heroSummary = `${weather.current.conditionText} hill weather — feels cooler in shade and after dusk.`;
  } else if (isHazyNow) {
    heroSummary = `${weather.current.conditionText} today with dry roads; mask helpful outdoors.`;
  } else if (weather.current.tempC >= 30) {
    heroSummary = `${weather.today.conditionText} and warm midday; cooler breeze after sunset.`;
  } else if (weather.current.tempC <= 12) {
    heroSummary = `Crisp ${weather.today.conditionText.toLowerCase()} weather; cool morning and evening.`;
  } else {
    heroSummary = `${weather.today.conditionText} through today with comfortable travel windows.`;
  }

  return {
    statusLabel,
    tone,
    heroPill,
    heroSummary,
    morningCondition: morning.text,
    morningPassed: weather.location.hour24 > 9,
    morningTone: morning.tone,
    eveningCondition: evening.text,
    eveningPassed: weather.location.hour24 > 19,
    eveningTone: evening.tone,
    guidanceNote,
    peakRainChance,
    peakRainHourLabel,
    dailyRainChance,
    bestMode,
    modes,
    placeContext: place,
    railNotice,
  };
}

export function buildOutfitAssessment(weather: WeatherResponse, unit: TemperatureUnit): OutfitAssessment {
  const { current, today } = weather;
  const place = getPlaceContext(weather.location.name, weather.location.region);
  const high = today.highC;
  const low = today.lowC;
  const feels = current.feelsLikeC;
  const rainChance = today.dailyChanceOfRain;
  const wind = current.windKph;
  const uvNow = current.uv;
  const uvPeak = today.uv;
  const humidity = current.humidity;
  const swing = high - low;
  const lowerCond = current.conditionText.toLowerCase();
  const isHazy = lowerCond.includes('haze') || lowerCond.includes('smoke') || lowerCond.includes('dust');
  const isWet = rainChance >= 40 || current.category === 'rain' || current.category === 'storm';

  // Hill stations feel noticeably colder than the raw daytime temperature reading
  // because of elevation, shaded slopes, damp mist, and sharp evening cooling.
  const effectiveTempC = place.isHillStation
    ? Math.min(feels, current.tempC) - place.chillOffsetC
    : feels;

  const recommendations: OutfitAssessment['recommendations'] = [];

  if (place.isHillStation) {
    if (effectiveTempC >= 19) {
      recommendations.push({
        id: 'base',
        icon: 'layers',
        title: 'Top layer (hill station)',
        text: 'Full-sleeve cotton or knit layer with a light fleece/cardigan — cooler in shade than midday reading',
      });
    } else if (effectiveTempC >= 13) {
      recommendations.push({
        id: 'base',
        icon: 'layers',
        title: 'Top layer (hill station)',
        text: 'Warm sweater, hoodie, or fleece over a full-sleeve shirt; keep a windproof outer layer handy',
      });
    } else if (effectiveTempC >= 7) {
      recommendations.push({
        id: 'base',
        icon: 'layers',
        title: 'Top layer (hill station)',
        text: 'Insulated or fleece jacket over layered sweaters; add a scarf or cap for chilly mornings and nights',
      });
    } else {
      recommendations.push({
        id: 'base',
        icon: 'layers',
        title: 'Top layer (cold hills)',
        text: 'Thermal inner layer, thick woollen sweater, insulated winter jacket, warm cap, and gloves',
      });
    }
  } else if (effectiveTempC >= 28) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      title: 'Top layer',
      text: 'Breathable cotton or linen shirt to handle warm, humid air',
    });
  } else if (effectiveTempC >= 20) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      title: 'Top layer',
      text: 'Light cotton tee or casual shirt; thin overshirt for AC offices',
    });
  } else if (effectiveTempC >= 14) {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      title: 'Top layer',
      text: 'Mid-weight shirt or light pullover for cool evening breeze',
    });
  } else if (effectiveTempC >= 7) {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      title: 'Top layer',
      text: 'Warm sweater with a light jacket for morning and night chill',
    });
  } else {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      title: 'Top layer',
      text: 'Layered thermal wear and insulated jacket for cold weather',
    });
  }

  if (isWet) {
    recommendations.push({
      id: 'rain',
      icon: 'umbrella',
      title: 'Rain cover',
      text: place.isHillStation
        ? `Waterproof windbreaker + umbrella (${rainChance}% rain) — wet hill air chills quickly`
        : `Compact umbrella or light waterproof jacket (${rainChance}% rain chance today)`,
    });
  } else if (isHazy) {
    recommendations.push({
      id: 'haze',
      icon: 'haze',
      title: 'Air comfort',
      text: 'Breathable mask or light scarf recommended for hazy outdoor air',
    });
  } else if (place.isHillStation) {
    recommendations.push({
      id: 'hill-chill',
      icon: current.isDay && uvNow >= 6 ? 'sun' : 'wind',
      title: 'Mountain chill',
      text:
        current.isDay && uvNow >= 6
          ? `Sunny UV (${uvNow} now) still hides crisp breeze — sunglasses + windbreaker or scarf for shade & dusk`
          : `Shaded slopes and dusk feel ~${Math.round(place.chillOffsetC)}°C cooler than plains readings; carry a scarf or beanie`,
    });
  } else if (current.isDay && uvNow >= 5) {
    recommendations.push({
      id: 'uv',
      icon: 'sun',
      title: 'Sun cover',
      text: `Sunglasses, cap, and sunscreen while UV is high (${uvNow} now)`,
    });
  } else if (!current.isDay && uvPeak >= 6) {
    recommendations.push({
      id: 'uv-night',
      icon: 'moon',
      title: 'Evening comfort',
      text: `No sun gear needed now (UV ${uvNow}); peak midday UV was ${uvPeak}`,
    });
  } else if (wind >= 26) {
    recommendations.push({
      id: 'wind',
      icon: 'wind',
      title: 'Wind layer',
      text: `Wind-resistant outer layer for ${formatWind(current.windKph, current.windMph, unit)} gusts`,
    });
  } else if (swing >= 8) {
    recommendations.push({
      id: 'swing',
      icon: 'layers',
      title: 'Layering',
      text: `Carry a removable layer for the ${formatTemp(low, today.lowF, unit)}–${formatTemp(high, today.highF, unit)} swing`,
    });
  } else {
    recommendations.push({
      id: 'comfort',
      icon: current.isDay ? 'sun' : 'moon',
      title: 'Fabric note',
      text: humidity >= 75 ? 'Quick-dry fabrics help stay comfortable in high humidity' : 'Standard everyday fabrics suit today well',
    });
  }

  let footwearNote: string;
  if (current.category === 'snow') {
    footwearNote = 'Grip-sole waterproof boots with woollen socks for icy or snowy paths.';
  } else if (place.isHillStation && isWet) {
    footwearNote = 'Closed grip-sole waterproof shoes or trekking sneakers with warm socks for slippery slopes.';
  } else if (place.isHillStation) {
    footwearNote = 'Closed sneakers or grip-sole walking shoes with warm socks for damp, sloped hill paths.';
  } else if (isWet) {
    footwearNote = 'Closed-toe water-resistant shoes or dark sandals handle wet streets best.';
  } else if (feels >= 28 && humidity >= 65) {
    footwearNote = 'Breathable sneakers or sandals keep commutes comfortable in warm humidity.';
  } else if (low <= 12) {
    footwearNote = 'Closed shoes with warmer socks recommended for the cooler start.';
  } else {
    footwearNote = 'Everyday sneakers or walking shoes fit today’s dry conditions.';
  }

  const hillNote = place.isHillStation
    ? `${place.contextLabel ?? 'Hill station'} · Adjusted for natural mountain cooling, mist & evening drop.`
    : undefined;

  return {
    currentUvLabel: getUvShortLabel(uvNow),
    peakUvLabel: getUvShortLabel(uvPeak),
    recommendations,
    footwearNote,
    hillNote,
  };
}
