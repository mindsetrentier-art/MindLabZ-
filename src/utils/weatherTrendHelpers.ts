import type { DailyForecastDay, HourlyForecastItem } from '../types/mapsWeather';
import { getWeatherVisuals, mapGoogleConditionToWmoCode } from './mapsWeatherHelpers';

export type WeatherIconVariant =
  | 'sunny'
  | 'clear-night'
  | 'partly-cloudy'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm';

export interface SevenDayTrendPoint {
  date: string;
  axisLabel: string;
  dayLabel: string;
  shortDate: string;
  tempMax: number;
  tempMin: number;
  tempAvg: number;
  humidity: number | null;
  precipitationProbability: number;
  weatherCode: number;
  weatherVariant: WeatherIconVariant;
  conditionText: string;
}

export interface SevenDayTrendSummary {
  points: SevenDayTrendPoint[];
  hasHumidityData: boolean;
  tempHighMax: number;
  tempLowMin: number;
  tempAvgMean: number;
  humidityAvg: number | null;
  humidityMin: number | null;
  humidityMax: number | null;
  tempSpread: number;
}

/**
 * Resolves a semantic animated icon variant from fetched WMO weather code,
 * daytime flag, and optional condition string/type.
 */
export function resolveWeatherIconVariant(
  weatherCode?: number | null,
  isDay = true,
  conditionHint?: string | null
): WeatherIconVariant {
  let code = typeof weatherCode === 'number' && Number.isFinite(weatherCode) ? weatherCode : 1;

  if (conditionHint && (weatherCode === null || weatherCode === undefined)) {
    code = mapGoogleConditionToWmoCode(conditionHint);
  }

  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  if (code === 1 || code === 2) return isDay ? 'partly-cloudy' : 'partly-cloudy-night';
  if (code === 0) return isDay ? 'sunny' : 'clear-night';

  return isDay ? 'partly-cloudy' : 'partly-cloudy-night';
}

function clampHumidity(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatAxisLabel(day: DailyForecastDay, index: number): string {
  if (index === 0) return 'Auj.';
  if (index === 1) return 'Dem.';
  const raw = (day.dayLabel || '').trim();
  if (raw) {
    return raw.length > 5 ? `${raw.slice(0, 4)}.` : raw;
  }
  return day.shortDate || `J+${index + 1}`;
}

/**
 * Builds normalized 7-day temperature and humidity trend series + KPI summary
 * from daily forecasts, using hourly humidity or today's current humidity only as
 * targeted fallback when a daily aggregate humidity field is absent.
 */
export function buildSevenDayWeatherTrend(
  dailyForecast: DailyForecastDay[],
  hourlyForecast: HourlyForecastItem[] = [],
  currentHumidity: number | null = null
): SevenDayTrendSummary {
  const slice = dailyForecast.slice(0, 7);
  if (slice.length === 0) {
    return {
      points: [],
      hasHumidityData: false,
      tempHighMax: 0,
      tempLowMin: 0,
      tempAvgMean: 0,
      humidityAvg: null,
      humidityMin: null,
      humidityMax: null,
      tempSpread: 0,
    };
  }

  const hourlyByDate = new Map<string, number[]>();
  for (const h of hourlyForecast) {
    if (!h.startTime || typeof h.humidity !== 'number' || !Number.isFinite(h.humidity)) continue;
    const dateKey = h.startTime.slice(0, 10);
    const arr = hourlyByDate.get(dateKey) || [];
    arr.push(h.humidity);
    hourlyByDate.set(dateKey, arr);
  }

  const points: SevenDayTrendPoint[] = slice.map((day, idx) => {
    const tempMax = Number(day.tempMax.toFixed(1));
    const tempMin = Number(day.tempMin.toFixed(1));
    const tempAvg = Number(((tempMax + tempMin) / 2).toFixed(1));

    let humidity: number | null =
      typeof day.humidity === 'number' && Number.isFinite(day.humidity)
        ? clampHumidity(day.humidity)
        : null;

    if (humidity === null && day.date) {
      const hourValues = hourlyByDate.get(day.date);
      if (hourValues && hourValues.length > 0) {
        const sum = hourValues.reduce((acc, v) => acc + v, 0);
        humidity = clampHumidity(sum / hourValues.length);
      }
    }

    if (
      humidity === null &&
      idx === 0 &&
      typeof currentHumidity === 'number' &&
      Number.isFinite(currentHumidity)
    ) {
      humidity = clampHumidity(currentHumidity);
    }

    const weatherCode =
      typeof day.weatherCode === 'number' && Number.isFinite(day.weatherCode)
        ? day.weatherCode
        : 1;
    const visuals = getWeatherVisuals(weatherCode, true);

    return {
      date: day.date,
      axisLabel: formatAxisLabel(day, idx),
      dayLabel: day.dayLabel,
      shortDate: day.shortDate,
      tempMax,
      tempMin,
      tempAvg,
      humidity,
      precipitationProbability: Math.round(Number(day.precipitationProbability ?? 0)),
      weatherCode,
      weatherVariant: resolveWeatherIconVariant(weatherCode, true, day.conditionText),
      conditionText: day.conditionText || visuals.shortLabelFr,
    };
  });

  const tempHighMax = Math.max(...points.map((p) => p.tempMax));
  const tempLowMin = Math.min(...points.map((p) => p.tempMin));
  const tempAvgMean = Number(
    (points.reduce((acc, p) => acc + p.tempAvg, 0) / points.length).toFixed(1)
  );
  const tempSpread = Number((tempHighMax - tempLowMin).toFixed(1));

  const humidityValues = points
    .map((p) => p.humidity)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const hasHumidityData = humidityValues.length > 0;
  const humidityAvg = hasHumidityData
    ? Math.round(humidityValues.reduce((acc, v) => acc + v, 0) / humidityValues.length)
    : null;
  const humidityMin = hasHumidityData ? Math.min(...humidityValues) : null;
  const humidityMax = hasHumidityData ? Math.max(...humidityValues) : null;

  return {
    points,
    hasHumidityData,
    tempHighMax,
    tempLowMin,
    tempAvgMean,
    humidityAvg,
    humidityMin,
    humidityMax,
    tempSpread,
  };
}
