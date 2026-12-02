import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, Thermometer, Droplets, CloudRain } from 'lucide-react';
import type { DailyForecastDay, HourlyForecastItem } from '../../types/mapsWeather';
import { buildSevenDayWeatherTrend, type SevenDayTrendPoint } from '../../utils/weatherTrendHelpers';
import { AnimatedWeatherIcon } from './AnimatedWeatherIcon';

type TrendViewMode = 'combined' | 'temperature' | 'humidity';

interface SevenDayWeatherTrendChartProps {
  locationName: string;
  dailyForecast: DailyForecastDay[];
  hourlyForecast: HourlyForecastItem[];
  currentHumidity: number | null;
  isLoading?: boolean;
}

interface CustomTooltipPayloadItem {
  payload?: SevenDayTrendPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}

const TrendTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl bg-white/95 backdrop-blur-xs border border-stone-200 px-3.5 py-2.5 shadow-md text-xs space-y-2 min-w-[205px]">
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-stone-100">
        <div className="flex items-center gap-2 min-w-0">
          <AnimatedWeatherIcon
            weatherCode={point.weatherCode}
            variant={point.weatherVariant}
            conditionText={point.conditionText}
            isDay
            size="md"
          />
          <div className="min-w-0">
            <span className="font-bold text-stone-900 block leading-tight">{point.dayLabel}</span>
            {point.conditionText && (
              <span className="text-[11px] text-stone-600 block truncate max-w-[130px]">
                {point.conditionText}
              </span>
            )}
          </div>
        </div>
        <span className="text-[11px] font-mono text-stone-500 tabular-nums shrink-0">
          {point.shortDate}
        </span>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-600 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#EA580C]" />
            Temp. max
          </span>
          <span className="font-bold text-stone-950">{point.tempMax.toFixed(1)}°C</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-600 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#532CD8]" />
            Temp. min
          </span>
          <span className="font-bold text-stone-950">{point.tempMin.toFixed(1)}°C</span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-600 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#F59E0B]" />
            Moyenne jour
          </span>
          <span className="font-semibold text-stone-800">{point.tempAvg.toFixed(1)}°C</span>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1 border-t border-stone-100">
          <span className="text-stone-600 inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-[#0284C7]" />
            Humidité
          </span>
          <span className="font-bold text-sky-800">
            {point.humidity !== null ? `${point.humidity}%` : 'N/D'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-500 inline-flex items-center gap-1.5">
            <CloudRain className="w-3 h-3 text-sky-600" />
            Risque pluie
          </span>
          <span className="font-medium text-stone-700">{point.precipitationProbability}%</span>
        </div>
      </div>
    </div>
  );
};

export const SevenDayWeatherTrendChart: React.FC<SevenDayWeatherTrendChartProps> = ({
  locationName,
  dailyForecast,
  hourlyForecast,
  currentHumidity,
  isLoading = false,
}) => {
  const [viewMode, setViewMode] = useState<TrendViewMode>('combined');

  const summary = useMemo(
    () => buildSevenDayWeatherTrend(dailyForecast, hourlyForecast, currentHumidity),
    [dailyForecast, hourlyForecast, currentHumidity]
  );

  if (isLoading && summary.points.length === 0) {
    return (
      <section className="rounded-2xl bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="h-4 w-56 rounded bg-stone-200 animate-pulse" />
            <div className="h-3 w-72 rounded bg-stone-100 animate-pulse" />
          </div>
          <div className="h-9 w-52 rounded-xl bg-stone-100 animate-pulse" />
        </div>
        <div className="h-[290px] w-full rounded-xl bg-[#FAF7F1] border border-stone-200/60 animate-pulse" />
      </section>
    );
  }

  if (summary.points.length === 0) {
    return (
      <section className="rounded-2xl bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center gap-2 text-stone-800 font-bold text-sm">
          <TrendingUp className="w-4 h-4 text-[#532CD8]" />
          <span>Tendance température &amp; humidité sur 7 jours</span>
        </div>
        <p className="text-xs text-stone-500 mt-2">
          Sélectionnez ou recherchez une localisation sur la carte pour afficher la courbe d’évolution
          thermique et hygrométrique sur 7 jours.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Visualisation de tendance météo sur 7 jours"
      className="rounded-2xl bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Header + Segmented View Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-stone-200/70">
        <div className="flex items-center gap-3">
          <AnimatedWeatherIcon
            weatherCode={summary.points[0].weatherCode}
            variant={summary.points[0].weatherVariant}
            conditionText={summary.points[0].conditionText}
            isDay
            size="md"
          />
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#532CD8]" />
              <span>Tendance température &amp; humidité ({summary.points.length} jours)</span>
            </h2>
            <p className="text-xs text-stone-500 flex flex-wrap items-center gap-1.5">
              <span>{locationName}</span>
              <span aria-hidden="true">·</span>
              <span>Variations quotidiennes (°C / % HR)</span>
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Mode d'affichage du graphique"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF7F1] border border-stone-200/80 self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'combined'}
            onClick={() => setViewMode('combined')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'combined'
                ? 'bg-white text-stone-950 shadow-2xs border border-stone-200/70'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Vue combinée
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'temperature'}
            onClick={() => setViewMode('temperature')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'temperature'
                ? 'bg-white text-stone-950 shadow-2xs border border-stone-200/70'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Températures
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'humidity'}
            onClick={() => setViewMode('humidity')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'humidity'
                ? 'bg-white text-stone-950 shadow-2xs border border-stone-200/70'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Humidité
          </button>
        </div>
      </div>

      {/* 4-Column Tabular Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
          <span className="text-stone-500 flex items-center gap-1 mb-1">
            <Thermometer className="w-3.5 h-3.5 text-[#EA580C]" />
            Plage 7 jours
          </span>
          <p className="text-sm font-extrabold text-stone-950 tabular-nums">
            {summary.tempLowMin.toFixed(0)}° – {summary.tempHighMax.toFixed(0)}°C
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
            Amplitude {summary.tempSpread.toFixed(1)}°C
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
          <span className="text-stone-500 flex items-center gap-1 mb-1">
            <Thermometer className="w-3.5 h-3.5 text-[#532CD8]" />
            Moyenne thermique
          </span>
          <p className="text-sm font-extrabold text-stone-950 tabular-nums">
            {summary.tempAvgMean.toFixed(1)}°C
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Sur {summary.points.length} jours</p>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
          <span className="text-stone-500 flex items-center gap-1 mb-1">
            <Droplets className="w-3.5 h-3.5 text-[#0284C7]" />
            Humidité moyenne
          </span>
          <p className="text-sm font-extrabold text-stone-950 tabular-nums">
            {summary.humidityAvg !== null ? `${summary.humidityAvg}%` : 'N/D'}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">Humidité relative</p>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
          <span className="text-stone-500 flex items-center gap-1 mb-1">
            <Droplets className="w-3.5 h-3.5 text-teal-600" />
            Variation HR
          </span>
          <p className="text-sm font-extrabold text-stone-950 tabular-nums">
            {summary.humidityMin !== null && summary.humidityMax !== null
              ? `${summary.humidityMin}% – ${summary.humidityMax}%`
              : 'N/D'}
          </p>
          <p className="text-[11px] text-stone-500 tabular-nums mt-0.5">
            {summary.humidityMin !== null && summary.humidityMax !== null
              ? `Écart ${summary.humidityMax - summary.humidityMin} pts`
              : 'Données partielles'}
          </p>
        </div>
      </div>

      {/* Recharts Interactive Dual-Axis Visualization */}
      <div className="w-full h-[290px] sm:h-[320px] pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={summary.points}
            margin={{ top: 10, right: 8, left: -12, bottom: 4 }}
          >
            <defs>
              <linearGradient id="tempMaxGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#EA580C" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#EA580C" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="humidityAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284C7" stopOpacity={0.24} />
                <stop offset="95%" stopColor="#0284C7" stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />

            <XAxis
              dataKey="axisLabel"
              tick={{ fill: '#57534E', fontSize: 11, fontWeight: 600 }}
              axisLine={{ stroke: '#D6D3D1' }}
              tickLine={false}
            />

            {(viewMode === 'combined' || viewMode === 'temperature') && (
              <YAxis
                yAxisId="temp"
                orientation="left"
                domain={['dataMin - 2', 'dataMax + 2']}
                tickFormatter={(val: number) => `${Math.round(val)}°`}
                tick={{ fill: '#78716C', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
            )}

            {(viewMode === 'combined' || viewMode === 'humidity') && (
              <YAxis
                yAxisId="humidity"
                orientation={viewMode === 'humidity' ? 'left' : 'right'}
                domain={[0, 100]}
                tickFormatter={(val: number) => `${Math.round(val)}%`}
                tick={{ fill: '#0369A1', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
            )}

            <Tooltip content={<TrendTooltip />} />

            {viewMode === 'combined' && (
              <>
                <Area
                  yAxisId="humidity"
                  type="monotone"
                  dataKey="humidity"
                  name="Humidité (%)"
                  stroke="#0284C7"
                  strokeWidth={2}
                  fill="url(#humidityAreaGradient)"
                  connectNulls
                  dot={{ r: 3, fill: '#0284C7', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempMax"
                  name="Temp. max (°C)"
                  stroke="#EA580C"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#EA580C', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempMin"
                  name="Temp. min (°C)"
                  stroke="#532CD8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#532CD8', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#532CD8', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </>
            )}

            {viewMode === 'temperature' && (
              <>
                <Area
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempMax"
                  name="Temp. max (°C)"
                  stroke="#EA580C"
                  strokeWidth={2.5}
                  fill="url(#tempMaxGradient)"
                  dot={{ r: 3.5, fill: '#EA580C', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempAvg"
                  name="Moyenne (°C)"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#F59E0B', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#F59E0B', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempMin"
                  name="Temp. min (°C)"
                  stroke="#532CD8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#532CD8', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#532CD8', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </>
            )}

            {viewMode === 'humidity' && (
              <>
                <Bar
                  yAxisId="humidity"
                  dataKey="humidity"
                  name="Humidité (%)"
                  fill="#0284C7"
                  fillOpacity={0.85}
                  radius={[6, 6, 0, 0]}
                  barSize={28}
                />
                <Line
                  yAxisId="humidity"
                  type="monotone"
                  dataKey="precipitationProbability"
                  name="Probabilité pluie (%)"
                  stroke="#532CD8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#532CD8', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#532CD8', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </>
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Explicit Unboxed Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
        <div className="flex flex-wrap items-center gap-4">
          {viewMode !== 'humidity' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#EA580C] rounded-full" />
                Temp. max (°C)
              </span>
              {viewMode === 'temperature' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#F59E0B] rounded-full" />
                  Moyenne (°C)
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-[#532CD8]" />
                Temp. min (°C)
              </span>
            </>
          )}
          {viewMode !== 'temperature' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0284C7]" />
              Humidité relative (%)
            </span>
          )}
          {viewMode === 'humidity' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dashed border-[#532CD8]" />
              Risque de précipitations (%)
            </span>
          )}
        </div>
        <span className="font-mono text-[10.5px] text-stone-400 tabular-nums">
          {summary.points[0].shortDate} → {summary.points[summary.points.length - 1].shortDate}
        </span>
      </div>
    </section>
  );
};
