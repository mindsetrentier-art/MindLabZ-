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
  getWindDescription,
  getAqiVisuals,
} from '../src/utils/mapsWeatherHelpers';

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
