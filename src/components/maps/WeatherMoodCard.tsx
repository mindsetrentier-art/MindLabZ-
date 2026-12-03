import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Droplets, MapPin, Wind, AlertTriangle } from 'lucide-react';
import { useGeoWeather } from '../../context/GeoWeatherContext';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';
import {
  getWeatherMoodSummary,
  getWeatherVisuals,
} from '../../utils/mapsWeatherHelpers';
import { gameAudio } from '../../utils/gameAudio';

export const WeatherMoodCard: React.FC<{ className?: string }> = ({ className = '' }) => {
  const {
    geoState,
    weather,
    precisionCurrent,
    weatherAlerts,
    isLocating,
  } = useGeoWeather();

  const temp =
    typeof precisionCurrent?.temperature === 'number'
      ? Math.round(precisionCurrent.temperature)
      : typeof weather?.temperature === 'number'
      ? Math.round(weather.temperature)
      : null;

  const feelsLike =
    typeof precisionCurrent?.feelsLike === 'number'
      ? Math.round(precisionCurrent.feelsLike)
      : typeof weather?.apparentTemperature === 'number'
      ? Math.round(weather.apparentTemperature)
      : null;

  const humidity =
    typeof precisionCurrent?.humidity === 'number'
      ? Math.round(precisionCurrent.humidity)
      : typeof weather?.humidity === 'number'
      ? Math.round(weather.humidity)
      : null;

  const windSpeed =
    typeof precisionCurrent?.windSpeed === 'number'
      ? Math.round(precisionCurrent.windSpeed)
      : typeof weather?.windSpeed === 'number'
      ? Math.round(weather.windSpeed)
      : null;

  const weatherCode =
    typeof precisionCurrent?.weatherCode === 'number'
      ? precisionCurrent.weatherCode
      : typeof weather?.weatherCode === 'number'
      ? weather.weatherCode
      : 1;

  const isDay = precisionCurrent?.isDay ?? weather?.isDay ?? true;
  const visuals = getWeatherVisuals(weatherCode, isDay);
  const mood = getWeatherMoodSummary(weatherCode, temp, isDay);

  const conditionText = precisionCurrent?.conditionText || visuals.shortLabelFr;
  const locationLabel = geoState.city || geoState.placeName || 'Localisation';
  const alertCount = Array.isArray(weatherAlerts) ? weatherAlerts.length : 0;

  return (
    <Link
      to="/maps-weather"
      onClick={() => gameAudio.playTap()}
      aria-label={`Weather Mood — ${locationLabel}, ${temp !== null ? `${temp}°C` : ''} ${conditionText}. Ouvrir la carte météo GPS.`}
      className={`group block relative overflow-hidden rounded-2xl border ${mood.accentBorder} bg-gradient-to-br ${mood.atmosphereWash} p-4 sm:px-5 sm:py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_6px_20px_-8px_rgba(24,20,17,0.08)] hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.96),0_12px_28px_-10px_rgba(24,20,17,0.12)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A656] ${className}`}
    >
      {/* Top Hairline Editorial Kicker */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-200/75">
        <div className="flex items-center gap-1.5 min-w-0 text-[10px] font-mono uppercase tracking-[0.14em] text-[#6E675F]">
          <span className={`font-bold ${mood.accentText}`}>Weather Mood</span>
          <span className="text-stone-300" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 truncate text-[#57514A]">
            <MapPin className="w-3 h-3 text-[#8E5B13] shrink-0" />
            <span className="truncate font-sans normal-case tracking-normal font-medium">
              {locationLabel}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {alertCount > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 whitespace-nowrap">
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              <span>Vigilance</span>
            </span>
          )}
          <span className="w-6 h-6 rounded-lg bg-white/80 border border-stone-200/80 flex items-center justify-center text-[#57514A] group-hover:bg-[#181411] group-hover:text-[#FAF8F5] group-hover:border-[#181411] transition-colors">
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>

      {/* Main Live Weather + Mood Body */}
      {isLocating && temp === null ? (
        <div className="pt-3 flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-stone-200/80" />
            <div className="space-y-1.5">
              <div className="w-24 h-3.5 rounded bg-stone-200/80" />
              <div className="w-36 h-2.5 rounded bg-stone-200/60" />
            </div>
          </div>
          <div className="w-10 h-6 rounded bg-stone-200/80" />
        </div>
      ) : (
        <div className="pt-3 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/85 border border-stone-200/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center justify-center shrink-0">
                <AnimatedWeatherIcon
                  weatherCode={weatherCode}
                  isDay={isDay}
                  conditionText={conditionText}
                  size="md"
                />
              </div>

              <div className="min-w-0">
                <h3 className="font-serif-editorial text-sm sm:text-[15px] font-bold text-[#181411] truncate leading-tight">
                  {mood.moodTitle}
                </h3>
                <p className="text-[11px] text-[#57514A] truncate mt-0.5">
                  {conditionText}
                  {feelsLike !== null && (
                    <span className="font-numeric tabular-nums text-[#6E675F]">
                      {' '}· Ressenti {feelsLike}°
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="font-numeric tabular-nums text-2xl font-extrabold tracking-tight text-[#181411] leading-none">
                {temp !== null ? `${temp}°` : '--°'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 text-[11px] text-[#57514A]">
            <p className="truncate">{mood.moodSubtitle}</p>
            <div className="flex items-center gap-2 shrink-0 font-numeric tabular-nums text-[#6E675F]">
              {humidity !== null && (
                <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                  <Droplets className="w-3 h-3 text-sky-600" />
                  <span>{humidity}%</span>
                </span>
              )}
              {windSpeed !== null && (
                <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                  <Wind className="w-3 h-3 text-teal-600" />
                  <span>{windSpeed} km/h</span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </Link>
  );
};
