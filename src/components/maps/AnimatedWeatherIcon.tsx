import React from 'react';
import {
  resolveWeatherIconVariant,
  type WeatherIconVariant,
} from '../../utils/weatherTrendHelpers';

export type WeatherIconSize = 'sm' | 'md' | 'lg' | 'xl';

interface AnimatedWeatherIconProps {
  weatherCode?: number | null;
  isDay?: boolean;
  conditionText?: string | null;
  variant?: WeatherIconVariant;
  size?: WeatherIconSize;
  className?: string;
  label?: string;
}

const SIZE_CLASSES: Record<WeatherIconSize, string> = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-11 h-11',
  xl: 'w-13 h-13',
};

export const AnimatedWeatherIcon: React.FC<AnimatedWeatherIconProps> = ({
  weatherCode,
  isDay = true,
  conditionText,
  variant,
  size = 'md',
  className = '',
  label,
}) => {
  const resolvedVariant =
    variant || resolveWeatherIconVariant(weatherCode, isDay, conditionText);
  const sizeClass = SIZE_CLASSES[size];
  const ariaLabel = label || conditionText || undefined;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${sizeClass} shrink-0 overflow-visible select-none ${className}`}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <defs>
        <radialGradient id="wxSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="65%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </radialGradient>
        <linearGradient id="wxCloudLight" x1="10" y1="14" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id="wxCloudStorm" x1="10" y1="12" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="wxMoonGrad" x1="14" y1="10" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {resolvedVariant === 'sunny' && (
        <g>
          <circle
            cx="24"
            cy="24"
            r="14"
            fill="#FDE68A"
            fillOpacity="0.32"
            className="weather-anim-sun-core"
          />
          <g className="weather-anim-sun-rays" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round">
            <line x1="24" y1="4.5" x2="24" y2="8.5" />
            <line x1="24" y1="39.5" x2="24" y2="43.5" />
            <line x1="4.5" y1="24" x2="8.5" y2="24" />
            <line x1="39.5" y1="24" x2="43.5" y2="24" />
            <line x1="10.2" y1="10.2" x2="13.1" y2="13.1" />
            <line x1="34.9" y1="34.9" x2="37.8" y2="37.8" />
            <line x1="37.8" y1="10.2" x2="34.9" y2="13.1" />
            <line x1="13.1" y1="34.9" x2="10.2" y2="37.8" />
          </g>
          <circle
            cx="24"
            cy="24"
            r="10"
            fill="url(#wxSunGlow)"
            stroke="#D97706"
            strokeWidth="1"
            className="weather-anim-sun-core"
          />
        </g>
      )}

      {resolvedVariant === 'clear-night' && (
        <g>
          <path
            d="M31.5 29.2A11.5 11.5 0 0 1 18.8 11a11.5 11.5 0 1 0 15.6 15.6 11.4 11.4 0 0 1-2.9 2.6Z"
            fill="url(#wxMoonGrad)"
            stroke="#D97706"
            strokeWidth="1"
            strokeLinejoin="round"
            className="weather-anim-sun-core"
          />
          <path
            d="M34 11.5L35 14L37.5 15L35 16L34 18.5L33 16L30.5 15L33 14L34 11.5Z"
            fill="#FACC15"
            className="weather-anim-star-1"
          />
          <circle cx="13" cy="14" r="1.5" fill="#FDE047" className="weather-anim-star-2" />
        </g>
      )}

      {resolvedVariant === 'partly-cloudy' && (
        <g>
          <g transform="translate(-5, -5) scale(0.76)">
            <g className="weather-anim-sun-rays" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round">
              <line x1="24" y1="5" x2="24" y2="9.5" />
              <line x1="24" y1="38.5" x2="24" y2="43" />
              <line x1="5" y1="24" x2="9.5" y2="24" />
              <line x1="38.5" y1="24" x2="43" y2="24" />
              <line x1="10.6" y1="10.6" x2="13.8" y2="13.8" />
              <line x1="34.2" y1="34.2" x2="37.4" y2="37.4" />
              <line x1="37.4" y1="10.6" x2="34.2" y2="13.8" />
              <line x1="13.8" y1="34.2" x2="10.6" y2="37.4" />
            </g>
            <circle cx="24" cy="24" r="9.5" fill="url(#wxSunGlow)" className="weather-anim-sun-core" />
          </g>
          <path
            d="M16 37h17.5a6.5 6.5 0 0 0 1.1-12.9A8.5 8.5 0 0 0 18.2 22a6.8 6.8 0 0 0-2.2 15Z"
            fill="url(#wxCloudLight)"
            stroke="#94A3B8"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
        </g>
      )}

      {resolvedVariant === 'partly-cloudy-night' && (
        <g>
          <g transform="translate(-4, -5) scale(0.75)">
            <path
              d="M31.5 29.2A11.5 11.5 0 0 1 18.8 11a11.5 11.5 0 1 0 15.6 15.6 11.4 11.4 0 0 1-2.9 2.6Z"
              fill="url(#wxMoonGrad)"
            />
            <circle cx="35" cy="13" r="1.6" fill="#FDE047" className="weather-anim-star-1" />
          </g>
          <path
            d="M15.5 37h18a6.5 6.5 0 0 0 1.1-12.9A8.5 8.5 0 0 0 18.2 22a6.8 6.8 0 0 0-2.7 15Z"
            fill="url(#wxCloudLight)"
            stroke="#94A3B8"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
        </g>
      )}

      {resolvedVariant === 'cloudy' && (
        <g>
          <path
            d="M21 28h14.5a5 5 0 0 0 .8-9.9 6.6 6.6 0 0 0-12.7-1.6A5.2 5.2 0 0 0 21 28Z"
            fill="#CBD5E1"
            stroke="#94A3B8"
            strokeWidth="1"
            className="weather-anim-cloud-back"
          />
          <path
            d="M12.5 36h20a6.5 6.5 0 0 0 1.1-12.9A8.6 8.6 0 0 0 17.2 21a7.1 7.1 0 0 0-4.7 15Z"
            fill="url(#wxCloudLight)"
            stroke="#64748B"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
        </g>
      )}

      {resolvedVariant === 'fog' && (
        <g>
          <path
            d="M13 27h20a5.8 5.8 0 0 0 1-11.5 7.8 7.8 0 0 0-14.8-1.9A6.4 6.4 0 0 0 13 27Z"
            fill="url(#wxCloudLight)"
            stroke="#94A3B8"
            strokeWidth="1.15"
            className="weather-anim-cloud-front"
          />
          <g stroke="#64748B" strokeWidth="2.2" strokeLinecap="round">
            <line x1="10" y1="32" x2="36" y2="32" className="weather-anim-mist-1" />
            <line x1="14" y1="37" x2="39" y2="37" className="weather-anim-mist-2" />
            <line x1="11" y1="42" x2="32" y2="42" className="weather-anim-mist-1" />
          </g>
        </g>
      )}

      {resolvedVariant === 'rain' && (
        <g>
          <path
            d="M12 29h21a6.4 6.4 0 0 0 1.1-12.7 8.6 8.6 0 0 0-16.4-2.1A7 7 0 0 0 12 29Z"
            fill="url(#wxCloudStorm)"
            stroke="#475569"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
          <g stroke="#0284C7" strokeWidth="2.3" strokeLinecap="round">
            <line x1="16" y1="33" x2="14" y2="39" className="weather-anim-rain-1" />
            <line x1="24" y1="33" x2="22" y2="39" className="weather-anim-rain-2" />
            <line x1="32" y1="33" x2="30" y2="39" className="weather-anim-rain-3" />
          </g>
        </g>
      )}

      {resolvedVariant === 'snow' && (
        <g>
          <path
            d="M12 29h21a6.4 6.4 0 0 0 1.1-12.7 8.6 8.6 0 0 0-16.4-2.1A7 7 0 0 0 12 29Z"
            fill="url(#wxCloudLight)"
            stroke="#64748B"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
          <g fill="#06B6D4">
            <circle cx="16" cy="35" r="2.1" className="weather-anim-snow-1" />
            <circle cx="24" cy="36" r="2.3" className="weather-anim-snow-2" />
            <circle cx="32" cy="35" r="2" className="weather-anim-snow-3" />
          </g>
        </g>
      )}

      {resolvedVariant === 'storm' && (
        <g>
          <path
            d="M12 28h21a6.3 6.3 0 0 0 1.1-12.5 8.5 8.5 0 0 0-16.3-2.1A6.9 6.9 0 0 0 12 28Z"
            fill="url(#wxCloudStorm)"
            stroke="#334155"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="weather-anim-cloud-front"
          />
          <polygon
            points="25,26 19.5,35 23.8,35 21.8,43.5 30,32.5 25.4,32.5"
            fill="#FACC15"
            stroke="#D97706"
            strokeWidth="0.7"
            strokeLinejoin="round"
            className="weather-anim-lightning"
          />
          <g stroke="#38BDF8" strokeWidth="2" strokeLinecap="round">
            <line x1="14.5" y1="32.5" x2="13" y2="37.5" className="weather-anim-rain-1" />
            <line x1="33.5" y1="32.5" x2="32" y2="37.5" className="weather-anim-rain-2" />
          </g>
        </g>
      )}
    </svg>
  );
};
