import type { HourlySlot, TemperatureUnit, WeatherResponse } from '../types/weather.ts';

export type CommuteModeId = 'train' | 'bus' | 'car' | 'bike';
export type CommuteRating = 'Best' | 'Good' | 'Caution' | 'Avoid';

export interface CommuteModeAdvice {
  id: CommuteModeId;
  label: string;
  rating: CommuteRating;
  tone: 'success' | 'info' | 'warning' | 'danger';
  reason: string;
  recommended: boolean;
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
  unit: TemperatureUnit
): { text: string; tone: 'default' | 'warning' | 'success'; wet: boolean; windy: boolean; lowVis: boolean; hazy: boolean } {
  if (!hours.length) {
    return { text: 'Steady conditions', tone: 'default', wet: false, windy: false, lowVis: false, hazy: false };
  }
  const maxRain = hours.reduce((m, h) => Math.max(m, h.chanceOfRain), 0);
  const maxWindKph = hours.reduce((m, h) => Math.max(m, h.windKph), 0);
  const maxWindMph = hours.reduce((m, h) => Math.max(m, h.windMph), 0);
  const minVis = hours.reduce((m, h) => Math.min(m, h.visKm), 99);
  const hasStorm = hours.some((h) => h.category === 'storm');
  const hasSnow = hours.some((h) => h.category === 'snow');
  const hazy = hours.some((h) => {
    const t = h.conditionText.toLowerCase();
    return t.includes('haze') || t.includes('smoke') || t.includes('dust') || t.includes('fog') || t.includes('mist');
  });
  const wet = hasStorm || hasSnow || maxRain >= 45;
  const windy = maxWindKph >= 30;
  const lowVis = minVis <= 4;

  if (hasStorm) {
    return { text: `Storm risk · ${maxRain}% rain`, tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (hasSnow) {
    return { text: 'Snow or slick roads', tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (maxRain >= 60) {
    return { text: `Likely rain · ${maxRain}%`, tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (maxRain >= 40) {
    return { text: `Possible showers · ${maxRain}%`, tone: 'warning', wet: true, windy, lowVis, hazy };
  }
  if (lowVis) {
    return { text: 'Low visibility · Mist/fog', tone: 'warning', wet: false, windy, lowVis: true, hazy };
  }
  if (hazy) {
    return { text: 'Hazy air · Dry roads', tone: 'default', wet: false, windy, lowVis, hazy: true };
  }
  if (windy) {
    return {
      text: `Breezy · ${formatWind(maxWindKph, maxWindMph, unit)}`,
      tone: 'warning',
      wet: false,
      windy: true,
      lowVis: false,
      hazy,
    };
  }
  return { text: 'Dry & clear travel', tone: 'success', wet: false, windy: false, lowVis: false, hazy };
}

function scoreToRating(score: number): { rating: CommuteRating; tone: CommuteModeAdvice['tone'] } {
  if (score >= 85) return { rating: 'Best', tone: 'success' };
  if (score >= 65) return { rating: 'Good', tone: 'info' };
  if (score >= 42) return { rating: 'Caution', tone: 'warning' };
  return { rating: 'Avoid', tone: 'danger' };
}

function buildModes(weather: WeatherResponse, unit: TemperatureUnit): { modes: CommuteModeAdvice[]; bestMode: CommuteModeAdvice } {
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
  const isLowVis = current.visKm <= 4;
  const isModVis = current.visKm <= 6;
  const isWindy = current.windKph >= 25 || current.gustKph >= 35;
  const isStrongWind = current.windKph >= 35 || current.gustKph >= 48;
  const isHot = current.feelsLikeC >= 34;
  const isWarm = current.feelsLikeC >= 29;
  const isVeryHumid = current.humidity >= 80;
  const windLabel = formatWind(current.windKph, current.windMph, unit);
  const visLabel = formatDistance(current.visKm, current.visMiles, unit);

  // Train / Metro
  let trainScore = 88;
  let trainReason = 'Weather-safe & smooth ride';
  if (isStorm) {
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

  // Car / Cab
  let carScore = 84;
  let carReason = 'Comfortable & weather-shielded';
  if (isStorm) {
    carScore = 70;
    carReason = 'Covered, allow extra traffic time';
  } else if (isRainingNow || rainRisk >= 60) {
    carScore = 78;
    carReason = 'Dry cabin · watch slick roads';
  } else if (isLowVis) {
    carScore = 68;
    carReason = `Use fog lights · ${visLabel} vis`;
  } else if (isHazy) {
    carScore = 84;
    carReason = 'AC cabin filters hazy air';
  } else if (isHot) {
    carScore = 88;
    carReason = 'Best shelter from heat';
  }

  // Bus
  let busScore = 79;
  let busReason = 'Reliable covered commute';
  if (isStorm) {
    busScore = 62;
    busReason = 'Possible delays & wet stops';
  } else if (isRainingNow || rainRisk >= 60) {
    busScore = 70;
    busReason = 'Carry umbrella to bus stop';
  } else if (isLowVis) {
    busScore = 66;
    busReason = `Slower pace · ${visLabel} vis`;
  } else if (isHazy) {
    busScore = 74;
    busReason = 'OK · wear mask at open stops';
  } else if (isHot && isVeryHumid) {
    busScore = 72;
    busReason = 'Warm wait at open stops';
  }

  // Bike / Two-Wheeler
  let bikeScore = 89;
  let bikeReason = 'Dry roads & clear visibility';
  if (isStorm) {
    bikeScore = 22;
    bikeReason = 'Unsafe · lightning & slick roads';
  } else if (isRainingNow || rainRisk >= 65) {
    bikeScore = 38;
    bikeReason = `Wet roads · ${rainRisk}% rain risk`;
  } else if (rainRisk >= 40) {
    bikeScore = 56;
    bikeReason = `Showers likely (${rainRisk}%) · gear up`;
  } else if (isStrongWind) {
    bikeScore = 44;
    bikeReason = `Strong gusts (${windLabel})`;
  } else if (isLowVis) {
    bikeScore = 40;
    bikeReason = `Low vis (${visLabel}) · ride slow`;
  } else if (isHazy) {
    bikeScore = 58;
    bikeReason = 'Smoky haze · wear a mask';
  } else if (isModVis) {
    bikeScore = 64;
    bikeReason = `Fair vis (${visLabel}) · stay alert`;
  } else if (isWindy) {
    bikeScore = 68;
    bikeReason = `Crosswinds near ${windLabel}`;
  } else if (isHot) {
    bikeScore = 54;
    bikeReason = `Very warm · feels ${formatTemp(current.feelsLikeC, current.feelsLikeF, unit)}`;
  } else if (isWarm && isVeryHumid) {
    bikeScore = 72;
    bikeReason = 'Dry but humid ride';
  }

  const rawList: Array<{ id: CommuteModeId; label: string; score: number; reason: string }> = [
    { id: 'train', label: 'Train', score: trainScore, reason: trainReason },
    { id: 'bus', label: 'Bus', score: busScore, reason: busReason },
    { id: 'car', label: 'Car', score: carScore, reason: carReason },
    { id: 'bike', label: 'Bike', score: bikeScore, reason: bikeReason },
  ];

  const topScore = Math.max(...rawList.map((m) => m.score));
  const bestId = rawList.find((m) => m.score === topScore)?.id ?? 'train';

  const modes: CommuteModeAdvice[] = rawList.map((item) => {
    const { rating, tone } = scoreToRating(item.score);
    const isBest = item.id === bestId;
    return {
      id: item.id,
      label: item.label,
      rating: isBest && item.score >= 78 ? 'Best' : rating === 'Best' ? 'Good' : rating,
      tone: isBest && item.score >= 78 ? 'success' : tone === 'success' ? 'info' : tone,
      reason: item.reason,
      recommended: isBest,
    };
  });

  const bestMode = modes.find((m) => m.recommended) ?? modes[0];
  return { modes, bestMode };
}

export function buildCommuteAssessment(weather: WeatherResponse, unit: TemperatureUnit): CommuteAssessment {
  const morningHours = weather.today.allHours.filter((h) => h.hour24 >= 7 && h.hour24 <= 9);
  const eveningHours = weather.today.allHours.filter((h) => h.hour24 >= 17 && h.hour24 <= 19);

  const morning = summarizeWindow(morningHours, unit);
  const evening = summarizeWindow(eveningHours, unit);

  let peakSlot = weather.today.allHours[0];
  for (const h of weather.today.allHours) {
    if (!peakSlot || h.chanceOfRain > peakSlot.chanceOfRain) {
      peakSlot = h;
    }
  }
  const peakRainChance = peakSlot ? peakSlot.chanceOfRain : weather.today.dailyChanceOfRain;
  const peakRainHourLabel = peakSlot ? peakSlot.timeLabel : 'today';
  const dailyRainChance = weather.today.dailyChanceOfRain;

  const { modes, bestMode } = buildModes(weather, unit);
  const hasStormNow = weather.current.category === 'storm';
  const lowerCond = weather.current.conditionText.toLowerCase();
  const isHazyNow = lowerCond.includes('haze') || lowerCond.includes('smoke') || lowerCond.includes('dust');

  let statusLabel = 'Clear commute';
  let tone: CommuteAssessment['tone'] = 'success';
  let heroPill = `Take ${bestMode.label} · Smooth roads`;
  let guidanceNote = `Overall good road conditions today. ${bestMode.label} is the easiest pick right now.`;

  if (hasStormNow || weather.today.allHours.some((h) => h.category === 'storm')) {
    statusLabel = 'Storm alert';
    tone = 'danger';
    heroPill = `Prefer ${bestMode.label} · Allow +15 min`;
    guidanceNote = `Avoid exposed two-wheeler trips during storm bands. ${bestMode.label} offers the safest covered commute.`;
  } else if (weather.current.category === 'rain' || (morning.wet && evening.wet) || dailyRainChance >= 65) {
    statusLabel = 'Wet commute';
    tone = 'warning';
    heroPill = `Prefer ${bestMode.label} · Wet roads`;
    guidanceNote = `Rain risk stays elevated (${dailyRainChance}% today, hourly peak ${peakRainChance}% around ${peakRainHourLabel}). ${bestMode.label} avoids slick roads.`;
  } else if (morning.wet && !evening.wet) {
    statusLabel = 'Wet morning';
    tone = 'warning';
    heroPill = `Prefer ${bestMode.label} · Drier evening`;
    guidanceNote = `Morning roads may be damp, easing later for the evening return. Take ${bestMode.label} or carry rain gear.`;
  } else if (!morning.wet && evening.wet) {
    statusLabel = 'Wet evening';
    tone = 'warning';
    heroPill = `Rain later · Pack cover`;
    guidanceNote = `Dry start expected with showers building later (${peakRainChance}% near ${peakRainHourLabel}). Plan covered transit for return.`;
  } else if (weather.current.visKm <= 4 || morning.lowVis || evening.lowVis) {
    statusLabel = 'Low visibility';
    tone = 'warning';
    heroPill = `Low visibility · Prefer ${bestMode.label}`;
    guidanceNote = `Reduced visibility (${formatDistance(weather.current.visKm, weather.current.visMiles, unit)}). ${bestMode.label} is safer than biking.`;
  } else if (isHazyNow) {
    statusLabel = 'Hazy air';
    tone = 'warning';
    heroPill = `Prefer ${bestMode.label} · Hazy skies`;
    guidanceNote = `Dry roads, though smoky haze is reported. Enclosed options like ${bestMode.label} are more comfortable; mask up if biking.`;
  } else if (weather.current.windKph >= 30 || morning.windy || evening.windy) {
    statusLabel = 'Breezy travel';
    tone = 'warning';
    heroPill = `Crosswinds · Take ${bestMode.label}`;
    guidanceNote = `Steady winds can affect bikes on open stretches and bridges; ${bestMode.label} offers better stability.`;
  }

  let heroSummary: string;
  if (morning.wet && !evening.wet) {
    heroSummary = 'Wet morning easing later today; drier return commute.';
  } else if (!morning.wet && evening.wet) {
    heroSummary = 'Dry morning ahead with showers developing by evening.';
  } else if (weather.current.category === 'rain' || dailyRainChance >= 65) {
    heroSummary = `${weather.current.conditionText} with wet-road risk today; covered travel advised.`;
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
  };
}

export function buildOutfitAssessment(weather: WeatherResponse, unit: TemperatureUnit): OutfitAssessment {
  const { current, today } = weather;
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

  const recommendations: OutfitAssessment['recommendations'] = [];

  if (feels >= 28) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      title: 'Top layer',
      text: 'Breathable cotton or linen shirt to handle warm, humid air',
    });
  } else if (feels >= 20) {
    recommendations.push({
      id: 'base',
      icon: 'shirt',
      title: 'Top layer',
      text: 'Light cotton tee or casual shirt; thin overshirt for AC offices',
    });
  } else if (feels >= 14) {
    recommendations.push({
      id: 'base',
      icon: 'layers',
      title: 'Top layer',
      text: 'Mid-weight shirt or light pullover for cool evening breeze',
    });
  } else if (feels >= 7) {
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
      text: `Compact umbrella or light waterproof jacket (${rainChance}% rain chance today)`,
    });
  } else if (isHazy) {
    recommendations.push({
      id: 'haze',
      icon: 'haze',
      title: 'Air comfort',
      text: 'Breathable mask or light scarf recommended for hazy outdoor air',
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
    footwearNote = 'Grip-sole waterproof boots recommended for slippery surfaces.';
  } else if (isWet) {
    footwearNote = 'Closed-toe water-resistant shoes or dark sandals handle wet streets best.';
  } else if (feels >= 28 && humidity >= 65) {
    footwearNote = 'Breathable sneakers or sandals keep commutes comfortable in warm humidity.';
  } else if (low <= 12) {
    footwearNote = 'Closed shoes with warmer socks recommended for the cooler start.';
  } else {
    footwearNote = 'Everyday sneakers or walking shoes fit today’s dry conditions.';
  }

  return {
    currentUvLabel: getUvShortLabel(uvNow),
    peakUvLabel: getUvShortLabel(uvPeak),
    recommendations,
    footwearNote,
  };
}
