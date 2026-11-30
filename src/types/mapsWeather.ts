export type GeoSourceType =
  | 'gps-high-accuracy'
  | 'google-geolocation'
  | 'places-autocomplete'
  | 'map-pick'
  | 'saved-location'
  | 'network-geo'
  | 'initializing';

export interface GeoPositionState {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
  placeName: string;
  subLocality: string;
  city: string;
  country: string;
  formattedAddress?: string;
  placeId?: string;
  plusCode?: string;
  source: GeoSourceType;
  lastUpdated: Date;
}

export interface WeatherInfo {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  precipitation?: number;
}

export interface PrecisionCurrentWeather {
  provider: 'google-weather' | 'open-meteo';
  temperature: number;
  feelsLike: number;
  dewPoint: number | null;
  humidity: number;
  uvIndex: number | null;
  windSpeed: number;
  windGust: number | null;
  windDirectionDeg: number | null;
  windCardinal: string | null;
  pressureMb: number | null;
  visibilityKm: number | null;
  cloudCover: number | null;
  precipitationPercent: number;
  precipitationMm: number;
  thunderstormProbability: number | null;
  isDay: boolean;
  conditionType: string;
  conditionText: string;
  iconBaseUri: string | null;
  weatherCode: number;
  history24h?: {
    maxTemp: number | null;
    minTemp: number | null;
    tempChange: number | null;
    qpfMm: number | null;
  };
  timeZoneId?: string;
  observedAt?: string;
}

export interface HourlyForecastItem {
  startTime: string;
  hourLabel: string;
  temperature: number;
  feelsLike: number;
  precipitationPercent: number;
  precipitationMm: number;
  windSpeed: number;
  windGust: number | null;
  humidity: number;
  uvIndex: number | null;
  cloudCover: number | null;
  isDay: boolean;
  conditionType: string;
  conditionText: string;
  iconBaseUri: string | null;
  weatherCode: number;
}

export interface DailyForecastDay {
  date: string;
  dayLabel: string;
  shortDate: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  windSpeedMax: number;
  precipitationProbability: number;
  uvIndex?: number;
  feelsLikeMax?: number | null;
  feelsLikeMin?: number | null;
  conditionText?: string | null;
  iconBaseUri?: string | null;
  precipitationMm?: number;
  windGustMax?: number | null;
  humidity?: number | null;
  cloudCover?: number | null;
  sunriseTime?: string | null;
  sunsetTime?: string | null;
  moonPhase?: string | null;
  nightConditionText?: string | null;
  nightIconBaseUri?: string | null;
  nightPrecipitationProbability?: number | null;
}

export interface WeatherAlertDataSource {
  publisher: string;
  name: string;
  authorityUri: string;
}

export interface WeatherAlertItem {
  alertId: string;
  title: string;
  eventType: string;
  areaName: string;
  description: string;
  severity: string;
  urgency: string;
  certainty: string;
  instruction: string[];
  startTime: string | null;
  expirationTime: string | null;
  dataSource: WeatherAlertDataSource;
}

export interface AirQualityInfo {
  europeanAqi: number;
  usAqi: number;
  uaqi?: number | null;
  category?: string;
  dominantPollutant?: string | null;
  levelFr: string;
  levelColor: string;
  pm25: number;
  pm10: number;
  no2: number;
  ozone: number;
  so2: number;
  co?: number | null;
  provider?: 'google-air-quality' | 'open-meteo';
  healthRecommendations?: {
    generalPopulation?: string;
    sensitiveGroups?: string;
    athletes?: string;
  };
}

export interface PollenTypeBreakdown {
  code: string;
  displayName: string;
  inSeason: boolean;
  upiValue: number;
  category: string;
  description?: string;
  recommendations?: string[];
}

export interface PollenPlantBreakdown {
  code: string;
  displayName: string;
  inSeason: boolean;
  upiValue: number;
  category: string;
  family?: string;
  season?: string;
}

export interface PollenInfo {
  overallRisk: 'Nul' | 'Faible' | 'Modéré' | 'Élevé' | 'Très élevé';
  overallRiskColor: string;
  upiMax?: number | null;
  provider?: 'google-pollen' | 'open-meteo';
  grass: number;
  birch: number;
  olive: number;
  ragweed: number;
  alder: number;
  mugwort: number;
  types?: PollenTypeBreakdown[];
  plants?: PollenPlantBreakdown[];
}

export interface MapsGroundingLink {
  title: string;
  uri: string;
  snippet?: string;
}

export interface SavedWeatherLocation {
  id: string;
  userId?: string;
  name: string;
  formattedAddress: string;
  placeId: string;
  latitude: number;
  longitude: number;
  isPinned: boolean;
  createdAt?: string | number;
  updatedAt?: string | number;
}
