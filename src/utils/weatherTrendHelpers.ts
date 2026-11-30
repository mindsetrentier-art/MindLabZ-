import type { DailyForecastDay, HourlyForecastItem } from '../types/mapsWeather';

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
      conditionText: day.conditionText || '',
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
