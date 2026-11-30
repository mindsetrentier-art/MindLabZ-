import React, { useState } from 'react';
import {
  MapPin,
  Crosshair,
  Wind,
  Droplets,
  Gauge,
  Eye,
  Sun,
  Cloud,
  Sunrise,
  Sunset,
  Moon,
  Thermometer,
  AlertTriangle,
  ExternalLink,
  Bookmark,
  Trash2,
  Leaf,
  Flower2,
  RefreshCw,
  Compass,
  Clock,
  Check,
} from 'lucide-react';
import { useGeoWeather } from '../context/GeoWeatherContext';
import { GoogleWeatherMap } from '../components/maps/GoogleWeatherMap';
import { SevenDayWeatherTrendChart } from '../components/maps/SevenDayWeatherTrendChart';
import {
  formatAlertSeverityFr,
  formatCardinalWindFr,
  formatMoonPhaseFr,
  getAqiVisuals,
  getGoogleWeatherIconUrl,
  getPollenRiskVisuals,
  getWeatherVisuals,
  getWindDescription,
} from '../utils/mapsWeatherHelpers';

function formatShortTime(iso?: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const MapsWeatherPage: React.FC = () => {
  const {
    geoState,
    isTrackingDeviceGps,
    isLocating,
    weather,
    precisionCurrent,
    hourlyForecast,
    dailyForecast,
    weatherAlerts,
    airQuality,
    pollen,
    providersUsed,
    savedLocations,
    refreshDeviceGps,
    inspectCoordinates,
    searchAddressAndInspect,
    saveCurrentLocation,
    deleteSavedLocation,
  } = useGeoWeather();

  const [justSaved, setJustSaved] = useState(false);

  const activeWeatherCode = precisionCurrent?.weatherCode ?? weather?.weatherCode ?? 0;
  const activeIsDay = precisionCurrent?.isDay ?? weather?.isDay ?? true;
  const activeTemp = precisionCurrent?.temperature ?? weather?.temperature ?? null;
  const activeFeelsLike =
    precisionCurrent?.feelsLike ?? weather?.apparentTemperature ?? activeTemp;
  const activeHumidity = precisionCurrent?.humidity ?? weather?.humidity ?? null;
  const activeWind = precisionCurrent?.windSpeed ?? weather?.windSpeed ?? null;
  const weatherVis = getWeatherVisuals(activeWeatherCode, activeIsDay);
  const CurrentIcon = weatherVis.icon;
  const currentGoogleIconUrl = getGoogleWeatherIconUrl(precisionCurrent?.iconBaseUri);

  const isAlreadySaved = savedLocations.some(
    (loc) =>
      Math.abs(loc.latitude - geoState.latitude) < 0.01 &&
      Math.abs(loc.longitude - geoState.longitude) < 0.01
  );

  const handleSaveLocation = async () => {
    await saveCurrentLocation();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-fadeIn">
      {/* Top Station Bar */}
      <section className="rounded-2xl bg-[#FAF7F1] border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-stone-500">
              Géolocalisation Google Maps &amp; Météo Haute Précision
            </p>
            <h1 className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#181411] tracking-tight">
              {geoState.city || geoState.placeName}
            </h1>
            <p className="text-xs text-stone-600 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-medium text-stone-800">
                <MapPin className="w-3.5 h-3.5 text-[#532CD8]" />
                {geoState.formattedAddress || geoState.placeName}
              </span>
              {geoState.plusCode && (
                <>
                  <span className="text-stone-300">·</span>
                  <span className="font-mono text-[11px] text-stone-500">{geoState.plusCode}</span>
                </>
              )}
              <span className="text-stone-300">·</span>
              <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                {geoState.latitude.toFixed(5)}°, {geoState.longitude.toFixed(5)}°
                {geoState.accuracy ? ` (±${geoState.accuracy}m)` : ''}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => refreshDeviceGps(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isLocating ? (
                <RefreshCw className="w-3.5 h-3.5 text-[#532CD8] animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 text-[#532CD8]" />
              )}
              <span>{isTrackingDeviceGps ? 'Actualiser GPS' : 'Ma position GPS'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveLocation()}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                justSaved || isAlreadySaved
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-[#532CD8] hover:bg-[#4321B8] border-[#532CD8] text-white'
              }`}
            >
              {justSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>
                {justSaved
                  ? 'Lieu enregistré'
                  : isAlreadySaved
                    ? 'Favori actif'
                    : 'Enregistrer ce lieu'}
              </span>
            </button>
          </div>
        </div>

        {/* Saved Locations Quick Strip */}
        {savedLocations.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <span className="text-[11px] font-semibold text-stone-500 shrink-0">
              Lieux enregistrés :
            </span>
            {savedLocations.map((loc) => {
              const isActive =
                Math.abs(loc.latitude - geoState.latitude) < 0.01 &&
                Math.abs(loc.longitude - geoState.longitude) < 0.01;
              return (
                <div
                  key={loc.id}
                  className={`inline-flex items-center rounded-xl border text-xs transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[#532CD8] text-white border-[#532CD8]'
                      : 'bg-white text-stone-800 border-stone-200 hover:border-[#532CD8]/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void inspectCoordinates(loc.latitude, loc.longitude, {
                        source: 'saved-location',
                        placeLabel: loc.name,
                        formattedAddress: loc.formattedAddress,
                        placeId: loc.placeId,
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{loc.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSavedLocation(loc.id)}
                    className={`pr-2.5 pl-1 py-1.5 cursor-pointer ${
                      isActive ? 'text-white/75 hover:text-white' : 'text-stone-400 hover:text-rose-600'
                    }`}
                    aria-label={`Supprimer ${loc.name}`}
                    title={`Supprimer ${loc.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Interactive Google Map + Places Autocomplete */}
        <GoogleWeatherMap
          latitude={geoState.latitude}
          longitude={geoState.longitude}
          placeName={geoState.formattedAddress || geoState.placeName}
          city={geoState.city}
          temperature={activeTemp}
          humidity={activeHumidity}
          windSpeed={activeWind}
          weatherCode={activeWeatherCode}
          conditionText={precisionCurrent?.conditionText || weatherVis.labelFr}
          isDay={activeIsDay}
          accuracyMeters={geoState.accuracy}
          savedLocations={savedLocations}
          heightClassName="h-[360px] sm:h-[430px]"
          onPickCoordinates={(lat, lng) => {
            void inspectCoordinates(lat, lng, { source: 'map-pick' });
          }}
          onSelectAutocompletePlace={(place) => {
            void inspectCoordinates(place.latitude, place.longitude, {
              source: 'places-autocomplete',
              placeLabel: place.name,
              formattedAddress: place.formattedAddress,
              placeId: place.placeId,
            });
          }}
          onFallbackAddressSearch={searchAddressAndInspect}
          onRequestDeviceGps={() => refreshDeviceGps(true)}
        />
      </section>

      {/* Real-Time Public Weather Alerts (with mandatory dataSource attribution!) */}
      {weatherAlerts.length > 0 && (
        <section className="space-y-3">
          {weatherAlerts.map((alert) => {
            const sev = formatAlertSeverityFr(alert.severity);
            return (
              <div
                key={alert.alertId}
                className="rounded-2xl bg-white border border-amber-300 p-5 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <h2 className="text-sm sm:text-base font-extrabold text-stone-950">
                      {alert.title}
                    </h2>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${sev.classes}`}>
                    {sev.label}
                  </span>
                </div>

                {alert.areaName && (
                  <p className="text-xs font-semibold text-stone-700">
                    Zone concernée : {alert.areaName}
                  </p>
                )}

                {alert.description && (
                  <p className="text-xs text-stone-600 leading-relaxed">{alert.description}</p>
                )}

                {alert.instruction.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-stone-700 space-y-1">
                    {alert.instruction.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                )}

                <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                  <span>
                    Source officielle :{' '}
                    <a
                      href={alert.dataSource.authorityUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#532CD8] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{alert.dataSource.name}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </span>
                  {alert.expirationTime && (
                    <span className="tabular-nums">
                      Fin estimée : {formatShortTime(alert.expirationTime)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Current Weather Conditions Hero + Atmospheric Metrics */}
      <section className="rounded-2xl bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-stone-200/70">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF7F1] border border-stone-200/90 flex items-center justify-center shrink-0">
              {currentGoogleIconUrl ? (
                <img
                  src={currentGoogleIconUrl}
                  alt={precisionCurrent?.conditionText || weatherVis.labelFr}
                  className="w-11 h-11 object-contain"
                />
              ) : (
                <CurrentIcon className={`w-9 h-9 ${weatherVis.color}`} />
              )}
            </div>
            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-5xl font-black text-[#181411] tabular-nums tracking-tight">
                  {activeTemp !== null ? `${activeTemp.toFixed(1)}°C` : '--°C'}
                </span>
                {activeFeelsLike !== null && (
                  <span className="text-xs sm:text-sm font-medium text-stone-600 tabular-nums">
                    Ressenti {activeFeelsLike.toFixed(1)}°C
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-stone-800 mt-1">
                {precisionCurrent?.conditionText || weatherVis.labelFr}
              </p>
              {precisionCurrent?.history24h &&
                precisionCurrent.history24h.maxTemp !== null &&
                precisionCurrent.history24h.minTemp !== null && (
                  <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                    Sur 24h : Min {precisionCurrent.history24h.minTemp.toFixed(1)}° · Max{' '}
                    {precisionCurrent.history24h.maxTemp.toFixed(1)}°
                  </p>
                )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
              <div className="flex items-center gap-1 text-stone-500 mb-1">
                <Wind className="w-3.5 h-3.5" />
                <span>Vent</span>
              </div>
              <p className="text-sm font-extrabold text-stone-900 tabular-nums">
                {activeWind !== null ? `${activeWind} km/h` : '--'}
                {precisionCurrent?.windCardinal
                  ? ` ${formatCardinalWindFr(precisionCurrent.windCardinal)}`
                  : ''}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                {precisionCurrent?.windGust
                  ? `Rafales ${precisionCurrent.windGust} km/h`
                  : activeWind !== null
                    ? getWindDescription(activeWind).label
                    : ''}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
              <div className="flex items-center gap-1 text-stone-500 mb-1">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                <span>Humidité &amp; Pluie</span>
              </div>
              <p className="text-sm font-extrabold text-stone-900 tabular-nums">
                {activeHumidity !== null ? `${activeHumidity}%` : '--'}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                Précip. {precisionCurrent?.precipitationPercent ?? 0}% (
                {precisionCurrent?.precipitationMm ?? 0} mm)
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
              <div className="flex items-center gap-1 text-stone-500 mb-1">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>UV &amp; Rosée</span>
              </div>
              <p className="text-sm font-extrabold text-stone-900 tabular-nums">
                UV {precisionCurrent?.uvIndex ?? dailyForecast[0]?.uvIndex ?? '--'}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                {precisionCurrent?.dewPoint !== null && precisionCurrent?.dewPoint !== undefined
                  ? `Rosée ${precisionCurrent.dewPoint.toFixed(1)}°C`
                  : 'Point de rosée N/D'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
              <div className="flex items-center gap-1 text-stone-500 mb-1">
                <Gauge className="w-3.5 h-3.5 text-[#532CD8]" />
                <span>Pression &amp; Visibilité</span>
              </div>
              <p className="text-sm font-extrabold text-stone-900 tabular-nums">
                {precisionCurrent?.pressureMb ? `${precisionCurrent.pressureMb} hPa` : '-- hPa'}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 tabular-nums flex items-center gap-1">
                <Eye className="w-3 h-3" />
                <span>
                  {precisionCurrent?.visibilityKm !== null &&
                  precisionCurrent?.visibilityKm !== undefined
                    ? `${precisionCurrent.visibilityKm} km`
                    : 'Visibilité N/D'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* 24-Hour Precision Hourly Forecast */}
        {hourlyForecast.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#532CD8]" />
                <span>Prévisions heure par heure (24 heures)</span>
              </h2>
              {precisionCurrent?.cloudCover !== null &&
                precisionCurrent?.cloudCover !== undefined && (
                  <span className="text-xs text-stone-500 tabular-nums flex items-center gap-1">
                    <Cloud className="w-3.5 h-3.5" />
                    Couverture nuageuse : {precisionCurrent.cloudCover}%
                  </span>
                )}
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
              {hourlyForecast.map((h, idx) => {
                const hVis = getWeatherVisuals(h.weatherCode, h.isDay);
                const HIcon = hVis.icon;
                const gIcon = getGoogleWeatherIconUrl(h.iconBaseUri);
                return (
                  <div
                    key={`${h.startTime}_${idx}`}
                    className={`min-w-[82px] p-3 rounded-xl border flex flex-col items-center justify-between text-center shrink-0 ${
                      idx === 0
                        ? 'bg-[#FAF7F1] border-[#532CD8]/40'
                        : 'bg-white border-stone-200/80'
                    }`}
                  >
                    <span className="text-xs font-bold text-stone-800 tabular-nums">
                      {idx === 0 ? 'Maint.' : h.hourLabel}
                    </span>
                    <div className="my-2">
                      {gIcon ? (
                        <img
                          src={gIcon}
                          alt={h.conditionText || hVis.shortLabelFr}
                          className="w-7 h-7 object-contain mx-auto"
                        />
                      ) : (
                        <HIcon className={`w-6 h-6 ${hVis.color}`} />
                      )}
                    </div>
                    <span className="text-sm font-black text-stone-950 tabular-nums">
                      {Math.round(h.temperature)}°
                    </span>
                    <span className="text-[10.5px] text-sky-700 font-semibold tabular-nums mt-0.5">
                      {h.precipitationPercent}% pluie
                    </span>
                    <span className="text-[10px] text-stone-500 tabular-nums">
                      {h.windSpeed} km/h
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 7-Day Temperature & Humidity Trend Visualization (Recharts) */}
      <SevenDayWeatherTrendChart
        locationName={geoState.city || geoState.placeName}
        dailyForecast={dailyForecast}
        hourlyForecast={hourlyForecast}
        currentHumidity={activeHumidity}
        isLoading={isLocating}
      />

      {/* 10-Day Precision Daily Forecast */}
      <section className="rounded-2xl bg-white border border-stone-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
          <h2 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#532CD8]" />
            <span>Prévisions détaillées sur {dailyForecast.length || 10} jours</span>
          </h2>
          {dailyForecast[0]?.sunriseTime && dailyForecast[0]?.sunsetTime && (
            <div className="flex items-center gap-3 text-xs text-stone-600 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Sunrise className="w-3.5 h-3.5 text-amber-500" />
                {formatShortTime(dailyForecast[0].sunriseTime)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Sunset className="w-3.5 h-3.5 text-orange-500" />
                {formatShortTime(dailyForecast[0].sunsetTime)}
              </span>
              {dailyForecast[0].moonPhase && (
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
                  {formatMoonPhaseFr(dailyForecast[0].moonPhase)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-stone-100">
          {dailyForecast.map((day, idx) => {
            const dVis = getWeatherVisuals(day.weatherCode, true);
            const DIcon = dVis.icon;
            const gIcon = getGoogleWeatherIconUrl(day.iconBaseUri);
            return (
              <div
                key={`${day.date}_${idx}`}
                className="py-3 grid grid-cols-12 items-center gap-2 text-xs"
              >
                <div className="col-span-4 sm:col-span-3">
                  <p className="font-bold text-stone-900">{day.dayLabel}</p>
                  <p className="text-[11px] text-stone-500 tabular-nums">{day.shortDate}</p>
                </div>

                <div className="col-span-4 sm:col-span-4 flex items-center gap-2">
                  {gIcon ? (
                    <img
                      src={gIcon}
                      alt={day.conditionText || dVis.shortLabelFr}
                      className="w-6 h-6 object-contain shrink-0"
                    />
                  ) : (
                    <DIcon className={`w-5 h-5 shrink-0 ${dVis.color}`} />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">
                      {day.conditionText || dVis.shortLabelFr}
                    </p>
                    <p className="text-[10.5px] text-sky-700 tabular-nums">
                      Pluie {day.precipitationProbability}%
                      {day.precipitationMm ? ` · ${day.precipitationMm.toFixed(1)} mm` : ''}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:flex sm:col-span-2 items-center gap-2 text-stone-600 tabular-nums">
                  <Wind className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>{day.windSpeedMax} km/h</span>
                </div>

                <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-2 font-bold tabular-nums">
                  <span className="text-sky-700">{Math.round(day.tempMin)}°</span>
                  <div className="w-12 h-1.5 rounded-full bg-gradient-to-r from-sky-300 via-amber-300 to-orange-500 hidden xs:block" />
                  <span className="text-stone-950">{Math.round(day.tempMax)}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Air Quality & Pollen Section (Balanced 2-Column Grid) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Air Quality Card */}
        <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-stone-200/70">
            <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <Leaf className="w-4 h-4 text-emerald-600" />
              <span>Qualité de l’Air</span>
            </h2>
            {airQuality && (
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${getAqiVisuals(airQuality.europeanAqi).badgeBg}`}
              >
                {airQuality.category || airQuality.levelFr}
              </span>
            )}
          </div>

          {airQuality ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                {typeof airQuality.uaqi === 'number' && (
                  <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                    <span className="text-[10px] font-mono text-stone-500 block">UAQI Google</span>
                    <span className="text-lg font-black text-stone-900">{airQuality.uaqi}</span>
                  </div>
                )}
                <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                  <span className="text-[10px] font-mono text-stone-500 block">EAQI EU</span>
                  <span className={`text-lg font-black ${airQuality.levelColor}`}>
                    {airQuality.europeanAqi}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                  <span className="text-[10px] font-mono text-stone-500 block">PM2.5 / PM10</span>
                  <span className="text-sm font-black text-stone-900">
                    {airQuality.pm25} / {airQuality.pm10}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="p-2 rounded-lg bg-stone-50 border border-stone-200/70">
                  <span className="text-stone-500 block text-[10px]">NO₂</span>
                  <strong className="text-stone-900">{airQuality.no2} µg/m³</strong>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 border border-stone-200/70">
                  <span className="text-stone-500 block text-[10px]">Ozone (O₃)</span>
                  <strong className="text-stone-900">{airQuality.ozone} µg/m³</strong>
                </div>
                <div className="p-2 rounded-lg bg-stone-50 border border-stone-200/70">
                  <span className="text-stone-500 block text-[10px]">SO₂</span>
                  <strong className="text-stone-900">{airQuality.so2} µg/m³</strong>
                </div>
              </div>

              {airQuality.healthRecommendations?.generalPopulation && (
                <p className="text-xs text-stone-600 leading-relaxed bg-[#FAF7F1] p-3 rounded-xl border border-stone-200/70">
                  {airQuality.healthRecommendations.generalPopulation}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-stone-500 py-4">Chargement des indices atmosphériques...</p>
          )}
        </div>

        {/* Pollen Card */}
        <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-stone-200/70">
            <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <Flower2 className="w-4 h-4 text-amber-600" />
              <span>Pollens &amp; Allergènes</span>
            </h2>
            {pollen && (
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${
                  getPollenRiskVisuals(
                    pollen.grass,
                    pollen.birch,
                    pollen.olive,
                    pollen.ragweed,
                    pollen.alder,
                    pollen.upiMax ?? null
                  ).badgeBg
                }`}
              >
                Risque {pollen.overallRisk}
              </span>
            )}
          </div>

          {pollen ? (
            <div className="space-y-3">
              {Array.isArray(pollen.types) && pollen.types.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {pollen.types.map((t) => (
                    <div
                      key={t.code}
                      className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80"
                    >
                      <span className="font-bold text-stone-900 block truncate">
                        {t.displayName}
                      </span>
                      <span className="text-base font-black text-[#532CD8] tabular-nums">
                        UPI {t.upiValue}
                      </span>
                      <span className="text-[10.5px] text-stone-500 block truncate">
                        {t.category}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                    <span className="text-stone-500 block text-[10px]">Graminées</span>
                    <strong className="text-stone-900">{pollen.grass} g/m³</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                    <span className="text-stone-500 block text-[10px]">Bouleau</span>
                    <strong className="text-stone-900">{pollen.birch} g/m³</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF7F1] border border-stone-200/80">
                    <span className="text-stone-500 block text-[10px]">Ambroisie</span>
                    <strong className="text-stone-900">{pollen.ragweed} g/m³</strong>
                  </div>
                </div>
              )}

              <p className="text-xs text-stone-600 leading-relaxed bg-[#FAF7F1] p-3 rounded-xl border border-stone-200/70">
                {
                  getPollenRiskVisuals(
                    pollen.grass,
                    pollen.birch,
                    pollen.olive,
                    pollen.ragweed,
                    pollen.alder,
                    pollen.upiMax ?? null
                  ).advice
                }
              </p>
            </div>
          ) : (
            <p className="text-xs text-stone-500 py-4">Analyse pollinique en cours...</p>
          )}
        </div>
      </section>

      {providersUsed.length > 0 && (
        <div className="flex items-center justify-between text-[11px] text-stone-500 px-1">
          <span className="inline-flex items-center gap-1.5">
            <Thermometer className="w-3.5 h-3.5" />
            Sources actives : {providersUsed.join(' · ')}
          </span>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${geoState.latitude},${geoState.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#532CD8] font-semibold hover:underline inline-flex items-center gap-1"
          >
            <span>Ouvrir dans Google Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
};
