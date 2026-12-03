import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GMP_SOLUTION_ATTRIBUTION_ID,
  mapGoogleConditionToWmoCode,
  formatCardinalWindFr,
  formatMoonPhaseFr,
  getPollenRiskVisuals,
  getGoogleWeatherIconUrl,
  formatAlertSeverityFr,
  getAlertPriorityWeight,
  sortWeatherAlertsByPriority,
  buildAlertsFingerprint,
  getAlertBannerVisuals,
  getWindDescription,
  getAqiVisuals,
  getWeatherMoodSummary,
} from '../src/utils/mapsWeatherHelpers';
import type { WeatherAlertItem } from '../src/types/mapsWeather';

test('GMP attribution ID matches required AI Studio solution ID', () => {
  assert.equal(GMP_SOLUTION_ATTRIBUTION_ID, 'gmp_mcp_codeassist_v1_aistudio');
});

test('mapGoogleConditionToWmoCode maps Google Weather conditions to accurate WMO codes', () => {
  assert.equal(mapGoogleConditionToWmoCode('CLEAR'), 0);
  assert.equal(mapGoogleConditionToWmoCode('MOSTLY_CLEAR'), 1);
  assert.equal(mapGoogleConditionToWmoCode('PARTLY_CLOUDY'), 2);
  assert.equal(mapGoogleConditionToWmoCode('CLOUDY'), 3);
  assert.equal(mapGoogleConditionToWmoCode('FOG'), 45);
  assert.equal(mapGoogleConditionToWmoCode('LIGHT_RAIN'), 61);
  assert.equal(mapGoogleConditionToWmoCode('HEAVY_RAIN'), 65);
  assert.equal(mapGoogleConditionToWmoCode('LIGHT_SNOW'), 73);
  assert.equal(mapGoogleConditionToWmoCode('THUNDERSTORM'), 95);
  assert.equal(mapGoogleConditionToWmoCode(undefined), 1);
});

test('formatCardinalWindFr and formatMoonPhaseFr return localized French strings', () => {
  assert.equal(formatCardinalWindFr('WEST_SOUTHWEST'), 'OSO');
  assert.equal(formatCardinalWindFr('NORTH'), 'N');
  assert.equal(formatCardinalWindFr(''), '');

  assert.equal(formatMoonPhaseFr('FULL_MOON'), 'Pleine lune');
  assert.equal(formatMoonPhaseFr('WAXING_CRESCENT'), 'Premier croissant');
  assert.equal(formatMoonPhaseFr(null), '');
});

test('getPollenRiskVisuals respects Google UPI index when present and concentration fallback otherwise', () => {
  assert.equal(getPollenRiskVisuals(0, 0, 0, 0, 0, 0).risk, 'Nul');
  assert.equal(getPollenRiskVisuals(0, 0, 0, 0, 0, 1).risk, 'Faible');
  assert.equal(getPollenRiskVisuals(0, 0, 0, 0, 0, 2).risk, 'Modéré');
  assert.equal(getPollenRiskVisuals(0, 0, 0, 0, 0, 3).risk, 'Élevé');
  assert.equal(getPollenRiskVisuals(0, 0, 0, 0, 0, 5).risk, 'Très élevé');

  assert.equal(getPollenRiskVisuals(5, 0, 0, 0, 0).risk, 'Faible');
  assert.equal(getPollenRiskVisuals(30, 0, 0, 0, 0).risk, 'Modéré');
  assert.equal(getPollenRiskVisuals(60, 0, 0, 0, 0).risk, 'Élevé');
  assert.equal(getPollenRiskVisuals(120, 0, 0, 0, 0).risk, 'Très élevé');
});

test('getGoogleWeatherIconUrl appends .svg only when extension is missing', () => {
  assert.equal(
    getGoogleWeatherIconUrl('https://maps.gstatic.com/weather/v1/sunny'),
    'https://maps.gstatic.com/weather/v1/sunny.svg'
  );
  assert.equal(
    getGoogleWeatherIconUrl('https://maps.gstatic.com/weather/v1/sunny.svg'),
    'https://maps.gstatic.com/weather/v1/sunny.svg'
  );
  assert.equal(getGoogleWeatherIconUrl(null), null);
});

test('formatAlertSeverityFr, getWindDescription, and getAqiVisuals classify ranges properly', () => {
  assert.equal(formatAlertSeverityFr('EXTREME').label, 'Alerte Extrême');
  assert.equal(formatAlertSeverityFr('SEVERE').label, 'Vigilance Sévère');
  assert.equal(formatAlertSeverityFr('MODERATE').label, 'Vigilance Modérée');
  assert.equal(formatAlertSeverityFr('MINOR').label, 'Information Météo');

  assert.equal(getWindDescription(5).level, 'calm');
  assert.equal(getWindDescription(15).level, 'breeze');
  assert.equal(getWindDescription(45).level, 'strong');

  assert.equal(getAqiVisuals(15).status, 'safe');
  assert.equal(getAqiVisuals(55).status, 'moderate');
  assert.equal(getAqiVisuals(95).status, 'alert');
});

test('sortWeatherAlertsByPriority orders alerts EXTREME -> SEVERE -> MODERATE -> MINOR -> UNKNOWN', () => {
  const mkAlert = (id: string, severity: string, expirationTime: string | null = null): WeatherAlertItem => ({
    alertId: id,
    title: `Alert ${id}`,
    eventType: 'WEATHER_ALERT',
    areaName: 'Zone Test',
    description: 'Test alert',
    severity,
    urgency: 'IMMEDIATE',
    certainty: 'OBSERVED',
    instruction: [],
    startTime: null,
    expirationTime,
    dataSource: {
      publisher: 'Météo-France',
      name: 'Météo-France',
      authorityUri: 'https://vigilance.meteofrance.fr/',
    },
  });

  const sorted = sortWeatherAlertsByPriority([
    mkAlert('a1', 'MINOR'),
    mkAlert('a2', 'MODERATE', '2026-12-03T20:00:00Z'),
    mkAlert('a3', 'EXTREME'),
    mkAlert('a4', 'SEVERE'),
    mkAlert('a5', 'MODERATE', '2026-12-03T14:00:00Z'),
  ]);

  assert.deepEqual(
    sorted.map((a) => a.alertId),
    ['a3', 'a4', 'a5', 'a2', 'a1']
  );

  const fp1 = buildAlertsFingerprint(sorted);
  const fp2 = buildAlertsFingerprint([...sorted].reverse());
  assert.equal(fp1, fp2);
  assert.equal(buildAlertsFingerprint([]), '');

  assert.equal(getAlertBannerVisuals('EXTREME').priorityLabel, 'Priorité critique');
  assert.equal(getAlertBannerVisuals('MODERATE').priorityLabel, 'Vigilance active');
  assert.equal(getAlertBannerVisuals('MINOR').priorityLabel, 'Bulletin météo');
});

test('getWeatherMoodSummary returns tailored mood cues for day, night, rain, storm, and temperature extremes', () => {
  assert.equal(getWeatherMoodSummary(0, 20, true).moodTitle, 'Clarté solaire');
  assert.equal(getWeatherMoodSummary(0, 30, true).moodTitle, 'Rayonnement vif');
  assert.equal(getWeatherMoodSummary(0, 4, true).moodTitle, 'Lucidité fraîche');
  assert.equal(getWeatherMoodSummary(0, 14, false).moodTitle, 'Clarté nocturne');
  assert.equal(getWeatherMoodSummary(61, 13, true).moodTitle, 'Calme introspectif');
  assert.equal(getWeatherMoodSummary(95, 18, true).moodTitle, 'Énergie électrique');
  assert.equal(getWeatherMoodSummary(73, -1, true).moodTitle, 'Quiétude cristalline');
  assert.equal(getWeatherMoodSummary(45, 9, true).moodTitle, 'Sérénité feutrée');
  assert.equal(getWeatherMoodSummary(3, 15, true).moodTitle, 'Concentration posée');
});
