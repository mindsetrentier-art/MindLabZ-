import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSevenDayWeatherTrend,
  resolveWeatherIconVariant,
} from '../src/utils/weatherTrendHelpers';
import type { DailyForecastDay, HourlyForecastItem } from '../src/types/mapsWeather';

function makeDay(index: number, overrides: Partial<DailyForecastDay> = {}): DailyForecastDay {
  const dayNum = String(index + 1).padStart(2, '0');
  return {
    date: `2026-12-${dayNum}`,
    dayLabel: index === 0 ? "Aujourd'hui" : index === 1 ? 'Demain' : `Jour ${index + 1}`,
    shortDate: `${dayNum} déc.`,
    weatherCode: 1,
    tempMax: 16 + index,
    tempMin: 8 + index,
    windSpeedMax: 14,
    precipitationProbability: 10 + index * 5,
    humidity: 60 + index * 2,
    conditionText: 'Éclaircies',
    ...overrides,
  };
}

test('buildSevenDayWeatherTrend limits series to 7 days and computes temperature/humidity summaries', () => {
  const days = Array.from({ length: 10 }, (_, idx) => makeDay(idx));
  const summary = buildSevenDayWeatherTrend(days);

  assert.equal(summary.points.length, 7);
  assert.equal(summary.hasHumidityData, true);
  assert.equal(summary.points[0].axisLabel, 'Auj.');
  assert.equal(summary.points[1].axisLabel, 'Dem.');
  assert.equal(summary.points[0].weatherCode, 1);
  assert.equal(summary.points[0].weatherVariant, 'partly-cloudy');
  assert.equal(summary.tempLowMin, 8);
  assert.equal(summary.tempHighMax, 22);
  assert.equal(summary.tempSpread, 14);
  assert.equal(summary.tempAvgMean, 15);
  assert.equal(summary.humidityMin, 60);
  assert.equal(summary.humidityMax, 72);
  assert.equal(summary.humidityAvg, 66);
});

test('resolveWeatherIconVariant maps WMO codes and day/night flags accurately', () => {
  assert.equal(resolveWeatherIconVariant(0, true), 'sunny');
  assert.equal(resolveWeatherIconVariant(0, false), 'clear-night');
  assert.equal(resolveWeatherIconVariant(2, true), 'partly-cloudy');
  assert.equal(resolveWeatherIconVariant(2, false), 'partly-cloudy-night');
  assert.equal(resolveWeatherIconVariant(3, true), 'cloudy');
  assert.equal(resolveWeatherIconVariant(45, true), 'fog');
  assert.equal(resolveWeatherIconVariant(61, true), 'rain');
  assert.equal(resolveWeatherIconVariant(73, true), 'snow');
  assert.equal(resolveWeatherIconVariant(95, true), 'storm');
  assert.equal(resolveWeatherIconVariant(undefined, true, 'HEAVY_RAIN'), 'rain');
});

test('buildSevenDayWeatherTrend derives missing daily humidity from hourly forecast or current humidity on day 0', () => {
  const days: DailyForecastDay[] = [
    makeDay(0, { humidity: null, weatherCode: 0, conditionText: '' }),
    makeDay(1, { humidity: null, weatherCode: 61, conditionText: 'Pluie légère' }),
    makeDay(2, { humidity: 120, weatherCode: 95, conditionText: 'Orages' }),
  ];

  const hourly: HourlyForecastItem[] = [
    {
      startTime: '2026-12-02T09:00:00Z',
      hourLabel: '09h',
      temperature: 14,
      feelsLike: 13,
      precipitationPercent: 10,
      precipitationMm: 0,
      windSpeed: 10,
      windGust: null,
      humidity: 70,
      uvIndex: 2,
      cloudCover: 20,
      isDay: true,
      conditionType: 'CLEAR',
      conditionText: 'Clair',
      iconBaseUri: null,
      weatherCode: 0,
    },
    {
      startTime: '2026-12-02T15:00:00Z',
      hourLabel: '15h',
      temperature: 17,
      feelsLike: 16,
      precipitationPercent: 20,
      precipitationMm: 0,
      windSpeed: 12,
      windGust: null,
      humidity: 50,
      uvIndex: 3,
      cloudCover: 30,
      isDay: true,
      conditionType: 'PARTLY_CLOUDY',
      conditionText: 'Éclaircies',
      iconBaseUri: null,
      weatherCode: 2,
    },
  ];

  const summary = buildSevenDayWeatherTrend(days, hourly, 78);

  assert.equal(summary.points[0].humidity, 78);
  assert.equal(summary.points[0].weatherVariant, 'sunny');
  assert.equal(summary.points[0].conditionText, 'Ensoleillé');
  assert.equal(summary.points[1].humidity, 60);
  assert.equal(summary.points[1].weatherVariant, 'rain');
  assert.equal(summary.points[2].humidity, 100);
  assert.equal(summary.points[2].weatherVariant, 'storm');
});

test('buildSevenDayWeatherTrend handles empty daily forecast gracefully', () => {
  const summary = buildSevenDayWeatherTrend([]);
  assert.equal(summary.points.length, 0);
  assert.equal(summary.hasHumidityData, false);
  assert.equal(summary.humidityAvg, null);
  assert.equal(summary.tempSpread, 0);
});
