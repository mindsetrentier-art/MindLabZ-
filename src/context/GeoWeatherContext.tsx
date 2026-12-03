import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { useApp } from './AppContext';
import {
  AirQualityInfo,
  DailyForecastDay,
  GeoPositionState,
  GeoSourceType,
  HourlyForecastItem,
  MapsGroundingLink,
  PollenInfo,
  PrecisionCurrentWeather,
  SavedWeatherLocation,
  WeatherAlertItem,
  WeatherInfo,
} from '../types/mapsWeather';
import {
  dispatchGmpQuotaExceededIfNeeded,
  getAqiVisuals,
  getPollenRiskVisuals,
  sortWeatherAlertsByPriority,
} from '../utils/mapsWeatherHelpers';
import {
  removeSavedWeatherLocation,
  saveWeatherLocation,
  subscribeToSavedLocations,
} from '../services/savedLocationsService';

const REALTIME_ALERTS_POLL_INTERVAL_MS = 180_000;

interface GeoWeatherContextValue {
  geoState: GeoPositionState;
  liveGpsCoords: { latitude: number; longitude: number; accuracy: number | null } | null;
  isTrackingDeviceGps: boolean;
  isLocating: boolean;
  weather: WeatherInfo | null;
  precisionCurrent: PrecisionCurrentWeather | null;
  hourlyForecast: HourlyForecastItem[];
  dailyForecast: DailyForecastDay[];
  weatherAlerts: WeatherAlertItem[];
  isLoadingAlerts: boolean;
  alertsLastUpdated: Date | null;
  alertsError: string | null;
  airQuality: AirQualityInfo | null;
  pollen: PollenInfo | null;
  mapsSummary: string | null;
  mapsLinks: MapsGroundingLink[];
  loadingMapsGrounding: boolean;
  providersUsed: string[];
  savedLocations: SavedWeatherLocation[];
  refreshDeviceGps: (includeMapsGrounding?: boolean) => void;
  fetchWeatherAlerts: (lat?: number, lon?: number) => Promise<WeatherAlertItem[]>;
  inspectCoordinates: (
    lat: number,
    lng: number,
    options?: {
      source?: GeoSourceType;
      placeLabel?: string;
      formattedAddress?: string;
      placeId?: string;
      includeMapsGrounding?: boolean;
    }
  ) => Promise<void>;
  searchAddressAndInspect: (address: string) => Promise<boolean>;
  saveCurrentLocation: (customName?: string) => Promise<void>;
  deleteSavedLocation: (id: string) => Promise<void>;
}

const GeoWeatherContext = createContext<GeoWeatherContextValue | null>(null);

export const GeoWeatherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser } = useApp();

  const [geoState, setGeoState] = useState<GeoPositionState>({
    latitude: 48.8566,
    longitude: 2.3522,
    accuracy: null,
    altitude: null,
    speed: null,
    placeName: 'Acquisition GPS haute précision...',
    subLocality: '',
    city: 'Paris',
    country: 'France',
    source: 'initializing',
    lastUpdated: new Date(),
  });

  const [liveGpsCoords, setLiveGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);
  const [isTrackingDeviceGps, setIsTrackingDeviceGps] = useState<boolean>(true);
  const [isLocating, setIsLocating] = useState<boolean>(true);

  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [precisionCurrent, setPrecisionCurrent] = useState<PrecisionCurrentWeather | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecastItem[]>([]);
  const [dailyForecast, setDailyForecast] = useState<DailyForecastDay[]>([]);
  const [weatherAlerts, setWeatherAlerts] = useState<WeatherAlertItem[]>([]);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState<boolean>(false);
  const [alertsLastUpdated, setAlertsLastUpdated] = useState<Date | null>(null);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityInfo | null>(null);
  const [pollen, setPollen] = useState<PollenInfo | null>(null);
  const [mapsSummary, setMapsSummary] = useState<string | null>(null);
  const [mapsLinks, setMapsLinks] = useState<MapsGroundingLink[]>([]);
  const [loadingMapsGrounding, setLoadingMapsGrounding] = useState<boolean>(false);
  const [providersUsed, setProvidersUsed] = useState<string[]>([]);
  const [savedLocations, setSavedLocations] = useState<SavedWeatherLocation[]>([]);

  const watchIdRef = useRef<number | null>(null);
  const lastFetchedCoordsRef = useRef<string>('');
  const isTrackingDeviceRef = useRef<boolean>(true);
  const latestCoordsRef = useRef<{ lat: number; lon: number }>({
    lat: 48.8566,
    lon: 2.3522,
  });

  useEffect(() => {
    isTrackingDeviceRef.current = isTrackingDeviceGps;
  }, [isTrackingDeviceGps]);

  useEffect(() => {
    latestCoordsRef.current = { lat: geoState.latitude, lon: geoState.longitude };
  }, [geoState.latitude, geoState.longitude]);

  useEffect(() => {
    const unsub = subscribeToSavedLocations(firebaseUser?.uid, (locs) => {
      setSavedLocations(locs);
    });
    return () => unsub();
  }, [firebaseUser?.uid]);

  const processOpenMeteoDailyFallback = useCallback((dailyData: any): DailyForecastDay[] => {
    if (!dailyData || !Array.isArray(dailyData.time)) {
      return [];
    }
    const days: DailyForecastDay[] = [];
    const count = Math.min(10, dailyData.time.length);
    for (let i = 0; i < count; i++) {
      const dateStr = dailyData.time[i];
      const d = new Date(`${dateStr}T12:00:00`);
      let dayLabel = d.toLocaleDateString('fr-FR', { weekday: 'short' });
      if (i === 0) dayLabel = "Aujourd'hui";
      else if (i === 1) dayLabel = 'Demain';

      days.push({
        date: dateStr,
        dayLabel: dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1),
        shortDate: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
        weatherCode: Number(dailyData.weather_code?.[i] ?? 0),
        tempMax: Number(dailyData.temperature_2m_max?.[i] ?? 18),
        tempMin: Number(dailyData.temperature_2m_min?.[i] ?? 10),
        windSpeedMax: Math.round(Number(dailyData.wind_speed_10m_max?.[i] ?? 12)),
        precipitationProbability: Math.round(
          Number(dailyData.precipitation_probability_max?.[i] ?? 0)
        ),
        uvIndex:
          dailyData.uv_index_max?.[i] !== undefined ? Number(dailyData.uv_index_max[i]) : undefined,
      });
    }
    return days;
  }, []);

  const fetchTelemetryForCoords = useCallback(
    async (
      lat: number,
      lon: number,
      accuracy: number | null,
      altitude: number | null,
      speed: number | null,
      source: GeoSourceType,
      options: {
        withMapsGrounding?: boolean;
        force?: boolean;
        overridePlaceLabel?: string;
        overrideFormattedAddress?: string;
        overridePlaceId?: string;
      } = {}
    ) => {
      const {
        withMapsGrounding = false,
        force = false,
        overridePlaceLabel,
        overrideFormattedAddress,
        overridePlaceId,
      } = options;

      const coordKey = `${lat.toFixed(4)},${lon.toFixed(4)},${withMapsGrounding}`;
      if (!force && lastFetchedCoordsRef.current === coordKey && !withMapsGrounding) {
        setGeoState((prev) => ({
          ...prev,
          latitude: lat,
          longitude: lon,
          accuracy: accuracy ?? prev.accuracy,
          altitude: altitude ?? prev.altitude,
          speed: speed ?? prev.speed,
          source,
          lastUpdated: new Date(),
        }));
        return;
      }
      lastFetchedCoordsRef.current = coordKey;

      if (withMapsGrounding) {
        setLoadingMapsGrounding(true);
      }

      try {
        const res = await fetch('/api/maps/telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            latitude: lat,
            longitude: lon,
            includeMapsGrounding: withMapsGrounding,
            includeFullForecast: true,
          }),
        });

        const data = res.ok ? await res.json() : null;
        if (data) {
          dispatchGmpQuotaExceededIfNeeded(data, res.status);

          if (Array.isArray(data.providersUsed)) {
            setProvidersUsed(data.providersUsed);
          }

          if (data.precision?.current) {
            setPrecisionCurrent(data.precision.current);
          } else if (data.weather) {
            setPrecisionCurrent({
              provider: 'open-meteo',
              temperature: Number(data.weather.temperature_2m ?? 20),
              feelsLike: Number(
                data.weather.apparent_temperature ?? data.weather.temperature_2m ?? 20
              ),
              dewPoint: null,
              humidity: Number(data.weather.relative_humidity_2m ?? 55),
              uvIndex: null,
              windSpeed: Math.round(Number(data.weather.wind_speed_10m ?? 8)),
              windGust: null,
              windDirectionDeg: null,
              windCardinal: null,
              pressureMb: null,
              visibilityKm: null,
              cloudCover: null,
              precipitationPercent: 0,
              precipitationMm: Number(data.weather.precipitation ?? 0),
              thunderstormProbability: null,
              isDay: Boolean(data.weather.is_day ?? 1),
              conditionType: 'OPEN_METEO',
              conditionText: '',
              iconBaseUri: null,
              weatherCode: Number(data.weather.weather_code ?? 0),
            });
          }

          if (data.weather) {
            setWeather({
              temperature: Number(data.weather.temperature_2m ?? 20),
              apparentTemperature: Number(
                data.weather.apparent_temperature ?? data.weather.temperature_2m ?? 20
              ),
              humidity: Number(data.weather.relative_humidity_2m ?? 55),
              windSpeed: Math.round(Number(data.weather.wind_speed_10m ?? 8)),
              weatherCode: Number(data.weather.weather_code ?? 0),
              isDay: Boolean(data.weather.is_day ?? 1),
              precipitation: Number(data.weather.precipitation ?? 0),
            });
          }

          if (Array.isArray(data.precision?.hourly)) {
            setHourlyForecast(data.precision.hourly);
          }

          if (Array.isArray(data.precision?.daily) && data.precision.daily.length > 0) {
            setDailyForecast(data.precision.daily);
          } else if (data.daily) {
            setDailyForecast(processOpenMeteoDailyFallback(data.daily));
          }

          if (Array.isArray(data.precision?.alerts)) {
            setWeatherAlerts(sortWeatherAlertsByPriority(data.precision.alerts));
          } else {
            setWeatherAlerts([]);
          }
          setAlertsLastUpdated(new Date());
          setAlertsError(null);

          if (data.airQuality) {
            const eAqi = Math.round(Number(data.airQuality.european_aqi ?? 25));
            const usAqi = Math.round(Number(data.airQuality.us_aqi ?? 30));
            const aqiVis = getAqiVisuals(eAqi);
            const pAir = data.precision?.airQuality;

            setAirQuality({
              europeanAqi: eAqi,
              usAqi,
              uaqi: pAir?.uaqi ?? null,
              category: pAir?.category || undefined,
              dominantPollutant: pAir?.dominantPollutant ?? null,
              provider: pAir?.provider || 'open-meteo',
              levelFr: aqiVis.levelFr,
              levelColor: aqiVis.levelColor,
              pm25: Number((data.airQuality.pm2_5 ?? 8).toFixed(1)),
              pm10: Number((data.airQuality.pm10 ?? 15).toFixed(1)),
              no2: Number((data.airQuality.nitrogen_dioxide ?? 22).toFixed(1)),
              ozone: Number((data.airQuality.ozone ?? 45).toFixed(1)),
              so2: Number((data.airQuality.sulphur_dioxide ?? 2).toFixed(1)),
              co: pAir?.co ?? null,
              healthRecommendations: pAir?.healthRecommendations,
            });

            const pPol = data.precision?.pollen;
            const grass = Number(pPol?.grass ?? data.airQuality.grass_pollen ?? 0);
            const birch = Number(pPol?.birch ?? data.airQuality.birch_pollen ?? 0);
            const olive = Number(pPol?.olive ?? data.airQuality.olive_pollen ?? 0);
            const ragweed = Number(pPol?.ragweed ?? data.airQuality.ragweed_pollen ?? 0);
            const alder = Number(pPol?.alder ?? data.airQuality.alder_pollen ?? 0);
            const mugwort = Number(pPol?.mugwort ?? data.airQuality.mugwort_pollen ?? 0);
            const pVis = getPollenRiskVisuals(
              grass,
              birch,
              olive,
              ragweed,
              alder,
              pPol?.upiMax ?? null
            );

            setPollen({
              overallRisk: pVis.risk,
              overallRiskColor: pVis.color,
              upiMax: pPol?.upiMax ?? null,
              provider: pPol?.provider || 'open-meteo',
              grass,
              birch,
              olive,
              ragweed,
              alder,
              mugwort,
              types: pPol?.types,
              plants: pPol?.plants,
            });
          }

          const g = data.geo || {};
          const locality =
            overridePlaceLabel || g.locality || g.city || g.principalSubdivision || '';
          const city = overridePlaceLabel || g.city || g.principalSubdivision || locality || '';
          const country = g.countryName || '';
          const formattedAddress = overrideFormattedAddress || g.formattedAddress || '';

          const displayPlace =
            formattedAddress ||
            [locality, city && city !== locality ? city : '', country].filter(Boolean).join(', ') ||
            `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;

          setGeoState({
            latitude: lat,
            longitude: lon,
            accuracy,
            altitude,
            speed,
            placeName: displayPlace,
            subLocality: locality,
            city: city || locality || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
            country,
            formattedAddress,
            placeId: overridePlaceId || g.placeId || '',
            plusCode: g.plusCode || '',
            source,
            lastUpdated: new Date(),
          });

          if (data.mapsSummary) {
            setMapsSummary(data.mapsSummary);
          }
          if (Array.isArray(data.mapsLinks) && data.mapsLinks.length > 0) {
            setMapsLinks(data.mapsLinks);
          }
        }
      } catch {
        // Direct browser resilience fallback if proxy unreachable
        try {
          const [wRes, airRes, gRes] = await Promise.all([
            fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_probability_max&timezone=auto`
            ),
            fetch(
              `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi,us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone,sulphur_dioxide,alder_pollen,birch_pollen,grass_pollen,olive_pollen,ragweed_pollen&timezone=auto`
            ),
            fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=fr`
            ),
          ]);

          if (wRes.ok) {
            const wJson = await wRes.json();
            if (wJson.current) {
              setWeather({
                temperature: Number(wJson.current.temperature_2m ?? 20),
                apparentTemperature: Number(wJson.current.apparent_temperature ?? 20),
                humidity: Number(wJson.current.relative_humidity_2m ?? 50),
                windSpeed: Math.round(Number(wJson.current.wind_speed_10m ?? 8)),
                weatherCode: Number(wJson.current.weather_code ?? 0),
                isDay: Boolean(wJson.current.is_day ?? 1),
              });
            }
            if (wJson.daily) {
              setDailyForecast(processOpenMeteoDailyFallback(wJson.daily));
            }
          }

          if (airRes.ok) {
            const aJson = await airRes.json();
            if (aJson.current) {
              const eAqi = Math.round(Number(aJson.current.european_aqi ?? 28));
              const aqiVis = getAqiVisuals(eAqi);
              setAirQuality({
                europeanAqi: eAqi,
                usAqi: Math.round(Number(aJson.current.us_aqi ?? 32)),
                levelFr: aqiVis.levelFr,
                levelColor: aqiVis.levelColor,
                pm25: Number((aJson.current.pm2_5 ?? 7).toFixed(1)),
                pm10: Number((aJson.current.pm10 ?? 14).toFixed(1)),
                no2: Number((aJson.current.nitrogen_dioxide ?? 18).toFixed(1)),
                ozone: Number((aJson.current.ozone ?? 42).toFixed(1)),
                so2: Number((aJson.current.sulphur_dioxide ?? 2).toFixed(1)),
              });
            }
          }

          if (gRes.ok) {
            const gJson = await gRes.json();
            const place = [gJson.locality || gJson.city, gJson.countryName]
              .filter(Boolean)
              .join(', ');
            setGeoState({
              latitude: lat,
              longitude: lon,
              accuracy,
              altitude,
              speed,
              placeName: overridePlaceLabel || place || `${lat.toFixed(5)}°, ${lon.toFixed(5)}°`,
              subLocality: gJson.locality || '',
              city: overridePlaceLabel || gJson.city || gJson.locality || 'Paris',
              country: gJson.countryName || '',
              source,
              lastUpdated: new Date(),
            });
          }
        } catch {
          // ignore
        }
      } finally {
        setIsLocating(false);
        setLoadingMapsGrounding(false);
      }
    },
    [processOpenMeteoDailyFallback]
  );

  const startDeviceGpsTracking = useCallback(
    (includeMapsGrounding = false) => {
      setIsLocating(true);
      setIsTrackingDeviceGps(true);
      isTrackingDeviceRef.current = true;

      const fetchServerGeolocateFallback = async () => {
        try {
          const res = await fetch('/api/maps/geolocate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ considerIp: true }),
          });
          if (res.ok) {
            const geoData = await res.json();
            dispatchGmpQuotaExceededIfNeeded(geoData, res.status);
            const lat = Number(geoData.latitude);
            const lon = Number(geoData.longitude);
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              setLiveGpsCoords({
                latitude: lat,
                longitude: lon,
                accuracy: geoData.accuracy ?? null,
              });
              await fetchTelemetryForCoords(
                lat,
                lon,
                geoData.accuracy ?? null,
                null,
                null,
                geoData.source === 'google-geolocation' ? 'google-geolocation' : 'network-geo',
                { withMapsGrounding: includeMapsGrounding, force: true }
              );
              return;
            }
          }
        } catch {
          // ignore
        }
        await fetchTelemetryForCoords(48.8566, 2.3522, null, null, null, 'network-geo', {
          withMapsGrounding: includeMapsGrounding,
          force: true,
        });
      };

      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        void fetchServerGeolocateFallback();
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude, accuracy, altitude, speed } = pos.coords;
          const acc = accuracy ? Math.round(accuracy) : null;
          setLiveGpsCoords({ latitude, longitude, accuracy: acc });
          void fetchTelemetryForCoords(
            latitude,
            longitude,
            acc,
            altitude ? Math.round(altitude) : null,
            speed ? Math.round(speed * 3.6) : null,
            'gps-high-accuracy',
            { withMapsGrounding: includeMapsGrounding, force: true }
          );
        },
        () => {
          void fetchServerGeolocateFallback();
        },
        {
          enableHighAccuracy: true,
          timeout: 9000,
          maximumAge: 0,
        }
      );

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy, altitude, speed } = pos.coords;
          const acc = accuracy ? Math.round(accuracy) : null;
          setLiveGpsCoords({ latitude, longitude, accuracy: acc });
          if (isTrackingDeviceRef.current) {
            void fetchTelemetryForCoords(
              latitude,
              longitude,
              acc,
              altitude ? Math.round(altitude) : null,
              speed ? Math.round(speed * 3.6) : null,
              'gps-high-accuracy',
              { withMapsGrounding: false }
            );
          }
        },
        () => {
          // ignore minor watch glitches
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 15000,
        }
      );
    },
    [fetchTelemetryForCoords]
  );

  const fetchWeatherAlerts = useCallback(
    async (lat?: number, lon?: number): Promise<WeatherAlertItem[]> => {
      const targetLat =
        typeof lat === 'number' && Number.isFinite(lat) ? lat : latestCoordsRef.current.lat;
      const targetLon =
        typeof lon === 'number' && Number.isFinite(lon) ? lon : latestCoordsRef.current.lon;

      setIsLoadingAlerts(true);
      setAlertsError(null);

      try {
        const res = await fetch(
          `/api/maps/alerts?latitude=${encodeURIComponent(
            String(targetLat)
          )}&longitude=${encodeURIComponent(String(targetLon))}&languageCode=fr`
        );
        const data = res.ok ? await res.json() : null;
        dispatchGmpQuotaExceededIfNeeded(data, res.status);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const sorted = Array.isArray(data?.alerts)
          ? sortWeatherAlertsByPriority(data.alerts)
          : [];
        setWeatherAlerts(sorted);
        setAlertsLastUpdated(new Date());
        return sorted;
      } catch {
        setAlertsError('Actualisation des alertes momentanément indisponible');
        return [];
      } finally {
        setIsLoadingAlerts(false);
      }
    },
    []
  );

  useEffect(() => {
    startDeviceGpsTracking(false);
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [startDeviceGpsTracking]);

  // Real-time background polling for active weather alerts on the selected coordinates
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      if (geoState.source === 'initializing') {
        return;
      }
      void fetchWeatherAlerts(latestCoordsRef.current.lat, latestCoordsRef.current.lon);
    }, REALTIME_ALERTS_POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [fetchWeatherAlerts, geoState.source]);

  const inspectCoordinates = useCallback(
    async (
      lat: number,
      lng: number,
      options: {
        source?: GeoSourceType;
        placeLabel?: string;
        formattedAddress?: string;
        placeId?: string;
        includeMapsGrounding?: boolean;
      } = {}
    ) => {
      setIsTrackingDeviceGps(false);
      isTrackingDeviceRef.current = false;
      setIsLocating(true);
      await fetchTelemetryForCoords(
        lat,
        lng,
        null,
        null,
        null,
        options.source || 'map-pick',
        {
          withMapsGrounding: options.includeMapsGrounding ?? false,
          force: true,
          overridePlaceLabel: options.placeLabel,
          overrideFormattedAddress: options.formattedAddress,
          overridePlaceId: options.placeId,
        }
      );
    },
    [fetchTelemetryForCoords]
  );

  const searchAddressAndInspect = useCallback(
    async (address: string): Promise<boolean> => {
      const q = address.trim();
      if (!q) return false;
      try {
        const res = await fetch(`/api/maps/geocode?address=${encodeURIComponent(q)}`);
        const data = await res.json();
        dispatchGmpQuotaExceededIfNeeded(data, res.status);
        const first = Array.isArray(data?.results) ? data.results[0] : null;
        if (first && Number.isFinite(first.latitude) && Number.isFinite(first.longitude)) {
          await inspectCoordinates(first.latitude, first.longitude, {
            source: 'places-autocomplete',
            placeLabel: first.city || q,
            formattedAddress: first.formattedAddress || q,
            placeId: first.placeId || '',
            includeMapsGrounding: false,
          });
          return true;
        }
      } catch {
        // ignore
      }
      return false;
    },
    [inspectCoordinates]
  );

  const saveCurrentLocation = useCallback(
    async (customName?: string) => {
      const saved = await saveWeatherLocation(firebaseUser?.uid, {
        name: customName || geoState.city || geoState.subLocality || 'Position sélectionnée',
        formattedAddress: geoState.formattedAddress || geoState.placeName || '',
        placeId: geoState.placeId || '',
        latitude: geoState.latitude,
        longitude: geoState.longitude,
        isPinned: false,
      });
      setSavedLocations((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
    },
    [firebaseUser?.uid, geoState]
  );

  const deleteSavedLocation = useCallback(
    async (id: string) => {
      await removeSavedWeatherLocation(firebaseUser?.uid, id);
      setSavedLocations((prev) => prev.filter((x) => x.id !== id));
    },
    [firebaseUser?.uid]
  );

  return (
    <GeoWeatherContext.Provider
      value={{
        geoState,
        liveGpsCoords,
        isTrackingDeviceGps,
        isLocating,
        weather,
        precisionCurrent,
        hourlyForecast,
        dailyForecast,
        weatherAlerts,
        isLoadingAlerts,
        alertsLastUpdated,
        alertsError,
        airQuality,
        pollen,
        mapsSummary,
        mapsLinks,
        loadingMapsGrounding,
        providersUsed,
        savedLocations,
        refreshDeviceGps: startDeviceGpsTracking,
        fetchWeatherAlerts,
        inspectCoordinates,
        searchAddressAndInspect,
        saveCurrentLocation,
        deleteSavedLocation,
      }}
    >
      {children}
    </GeoWeatherContext.Provider>
  );
};

export function useGeoWeather(): GeoWeatherContextValue {
  const ctx = useContext(GeoWeatherContext);
  if (!ctx) {
    throw new Error('useGeoWeather must be used inside GeoWeatherProvider');
  }
  return ctx;
}
