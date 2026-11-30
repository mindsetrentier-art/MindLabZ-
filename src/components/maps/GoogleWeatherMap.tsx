import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Search,
  Crosshair,
  MapPin,
  Wind,
  Droplets,
  Loader2,
  X,
} from 'lucide-react';
import {
  GMP_SOLUTION_ATTRIBUTION_ID,
  getWeatherVisuals,
} from '../../utils/mapsWeatherHelpers';
import { SavedWeatherLocation } from '../../types/mapsWeather';

interface PlacesSearchBarProps {
  onPlacePicked: (payload: {
    latitude: number;
    longitude: number;
    name: string;
    formattedAddress: string;
    placeId: string;
  }) => void;
  onFallbackAddressSearch?: (address: string) => Promise<boolean>;
}

const PlacesSearchBar: React.FC<PlacesSearchBarProps> = ({
  onPlacePicked,
  onFallbackAddressSearch,
}) => {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
    setDropdownOpen(false);
  }, []);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!trimmed || !placesLib) {
      if (suggestions.length > 0) setSuggestions([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        setIsSearching(true);
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
        });
        setSuggestions(res.suggestions || []);
        setDropdownOpen((res.suggestions || []).length > 0);
      } catch (err: any) {
        const msg = String(err?.message || err || '');
        if (/OverQuota|RESOURCE_EXHAUSTED|429/i.test(msg)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [inputValue, placesLib]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        const loc = place.location;
        if (loc) {
          onPlacePicked({
            latitude: loc.lat(),
            longitude: loc.lng(),
            name: place.displayName || suggestion.placePrediction.text.text,
            formattedAddress:
              place.formattedAddress || suggestion.placePrediction.text.text,
            placeId: place.id || '',
          });
          setInputValue(place.formattedAddress || suggestion.placePrediction.text.text);
        }
      } finally {
        resetSession();
      }
    },
    [placesLib, onPlacePicked, resetSession]
  );

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suggestions.length > 0) {
      await handleSelectSuggestion(suggestions[0]);
      return;
    }
    if (inputValue.trim() && onFallbackAddressSearch) {
      setIsSearching(true);
      await onFallbackAddressSearch(inputValue.trim());
      setIsSearching(false);
      setDropdownOpen(false);
    }
  };

  return (
    <div className="relative w-full">
      <form onSubmit={handleFormSubmit} className="relative flex items-center">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setDropdownOpen(true);
          }}
          placeholder="Rechercher une ville, une adresse ou un quartier sur Google Maps..."
          className="w-full min-h-[44px] pl-10 pr-20 py-2.5 rounded-xl bg-white border border-stone-200/90 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#532CD8]/30 focus:border-[#532CD8] shadow-2xs"
          aria-label="Rechercher un lieu pour la météo"
        />
        {inputValue && (
          <button
            type="button"
            onClick={() => {
              setInputValue('');
              resetSession();
            }}
            className="absolute right-11 p-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
            aria-label="Effacer la recherche"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 min-h-[34px] px-2.5 rounded-lg bg-[#532CD8] hover:bg-[#4321B8] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center"
          title="Localiser"
        >
          {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Aller'}
        </button>
      </form>

      {dropdownOpen && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 left-0 right-0 mt-1.5 rounded-xl bg-white border border-stone-200 shadow-xl overflow-hidden divide-y divide-stone-100 max-h-64 overflow-y-auto"
        >
          {suggestions.map((suggestion, idx) => {
            const mainText = suggestion.placePrediction?.text.text || '';
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(suggestion)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-xs sm:text-sm text-stone-800 hover:bg-[#FAF7F1] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#532CD8] shrink-0" />
                  <span className="truncate font-medium">{mainText}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface MapCameraControllerProps {
  center: { lat: number; lng: number };
  zoom?: number;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({ center, zoom }) => {
  const map = useMap();
  const prevRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    const key = `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
    if (prevRef.current !== key) {
      prevRef.current = key;
      map.panTo(center);
      if (typeof zoom === 'number') {
        const currentZoom = map.getZoom();
        if (!currentZoom || currentZoom < 8) {
          map.setZoom(zoom);
        }
      }
    }
  }, [map, center, zoom]);

  return null;
};

export interface GoogleWeatherMapProps {
  latitude: number;
  longitude: number;
  placeName: string;
  city: string;
  temperature?: number | null;
  humidity?: number | null;
  windSpeed?: number | null;
  weatherCode?: number;
  conditionText?: string;
  isDay?: boolean;
  accuracyMeters?: number | null;
  savedLocations?: SavedWeatherLocation[];
  heightClassName?: string;
  compact?: boolean;
  showSearchBar?: boolean;
  onPickCoordinates: (lat: number, lng: number) => void;
  onSelectAutocompletePlace?: (payload: {
    latitude: number;
    longitude: number;
    name: string;
    formattedAddress: string;
    placeId: string;
  }) => void;
  onFallbackAddressSearch?: (address: string) => Promise<boolean>;
  onRequestDeviceGps?: () => void;
}

export const GoogleWeatherMap: React.FC<GoogleWeatherMapProps> = ({
  latitude,
  longitude,
  placeName,
  city,
  temperature,
  humidity,
  windSpeed,
  weatherCode = 0,
  conditionText,
  isDay = true,
  accuracyMeters,
  savedLocations = [],
  heightClassName = 'h-[360px] sm:h-[420px] lg:h-[460px]',
  compact = false,
  showSearchBar = true,
  onPickCoordinates,
  onSelectAutocompletePlace,
  onFallbackAddressSearch,
  onRequestDeviceGps,
}) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState<boolean>(!compact);
  const [mapLoadError, setMapLoadError] = useState<boolean>(false);

  const weatherVis = getWeatherVisuals(weatherCode, isDay);
  const WeatherIcon = weatherVis.icon;

  const center = { lat: latitude, lng: longitude };

  if (!apiKey || mapLoadError) {
    return (
      <div
        className={`w-full ${heightClassName} rounded-2xl border border-stone-200 bg-[#FAF7F1] flex flex-col items-center justify-center p-6 text-center space-y-3`}
      >
        <MapPin className="w-8 h-8 text-[#532CD8]" />
        <div className="space-y-1 max-w-md">
          <p className="text-sm font-bold text-stone-900">
            Carte Google Maps indisponible pour le moment
          </p>
          <p className="text-xs text-stone-600">
            Position active : {placeName} ({latitude.toFixed(4)}°, {longitude.toFixed(4)}°). Les
            données météorologiques restent actives.
          </p>
        </div>
        {onRequestDeviceGps && (
          <button
            type="button"
            onClick={onRequestDeviceGps}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#532CD8] text-white text-xs font-semibold cursor-pointer"
          >
            Actualiser ma position GPS
          </button>
        )}
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="fr"
      region="FR"
      onError={() => {
        setMapLoadError(true);
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }}
    >
      <div className="space-y-3">
        {showSearchBar && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <PlacesSearchBar
                onPlacePicked={(payload) => {
                  if (onSelectAutocompletePlace) {
                    onSelectAutocompletePlace(payload);
                  } else {
                    onPickCoordinates(payload.latitude, payload.longitude);
                  }
                  setInfoOpen(true);
                }}
                onFallbackAddressSearch={onFallbackAddressSearch}
              />
            </div>
            {onRequestDeviceGps && (
              <button
                type="button"
                onClick={onRequestDeviceGps}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF7F1] border border-stone-200/90 text-stone-900 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 shadow-2xs"
                title="Recentrer sur ma position GPS haute précision"
              >
                <Crosshair className="w-4 h-4 text-[#532CD8]" />
                <span>Ma position GPS</span>
              </button>
            )}
          </div>
        )}

        <div
          className={`relative w-full ${heightClassName} rounded-2xl overflow-hidden border border-stone-200/90 shadow-sm bg-[#EBE6DC]`}
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={center}
            defaultZoom={compact ? 11 : 12}
            gestureHandling={compact ? 'cooperative' : 'greedy'}
            disableDefaultUI={compact}
            streetViewControl={false}
            mapTypeControl={!compact}
            fullscreenControl={!compact}
            internalUsageAttributionIds={[GMP_SOLUTION_ATTRIBUTION_ID]}
            onClick={(e) => {
              const latLng = e.detail?.latLng;
              if (latLng) {
                onPickCoordinates(latLng.lat, latLng.lng);
                setInfoOpen(true);
              }
            }}
            className="w-full h-full"
          >
            <MapCameraController center={center} zoom={compact ? 11 : 12} />

            {/* Saved Locations Markers */}
            {savedLocations
              .filter(
                (loc) =>
                  Math.abs(loc.latitude - latitude) > 0.005 ||
                  Math.abs(loc.longitude - longitude) > 0.005
              )
              .map((loc) => (
                <AdvancedMarker
                  key={loc.id}
                  position={{ lat: loc.latitude, lng: loc.longitude }}
                  title={`${loc.name} — Cliquer pour voir la météo`}
                  onClick={() => {
                    onPickCoordinates(loc.latitude, loc.longitude);
                    setInfoOpen(true);
                  }}
                >
                  <Pin
                    background="#0F766E"
                    glyphColor="#FAF7F1"
                    borderColor="#115E59"
                    scale={0.85}
                  />
                </AdvancedMarker>
              ))}

            {/* Active Selected / GPS Marker */}
            <AdvancedMarker
              ref={markerRef}
              position={center}
              draggable={!compact}
              title={`${city || placeName} — Déplacer ou cliquer`}
              onClick={() => setInfoOpen((prev) => !prev)}
              onDragEnd={(e) => {
                const pos = e.latLng;
                if (pos) {
                  onPickCoordinates(pos.lat(), pos.lng());
                  setInfoOpen(true);
                }
              }}
            >
              <Pin
                background="#532CD8"
                glyphColor="#FAF7F1"
                borderColor="#3E2C8A"
                scale={1.1}
              />
            </AdvancedMarker>

            {infoOpen && marker && (
              <InfoWindow
                anchor={marker}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div className="min-w-[190px] max-w-[240px] p-1 text-stone-900 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-stone-950 leading-tight">
                        {city || placeName}
                      </p>
                      <p className="text-[10.5px] text-stone-500 line-clamp-2 mt-0.5">
                        {placeName}
                      </p>
                    </div>
                    <WeatherIcon className={`w-5 h-5 shrink-0 ${weatherVis.color}`} />
                  </div>

                  {typeof temperature === 'number' && (
                    <div className="flex items-baseline gap-2 pt-1 border-t border-stone-200/80">
                      <span className="text-lg font-black tabular-nums text-stone-950">
                        {temperature.toFixed(1)}°C
                      </span>
                      <span className="text-[11px] font-medium text-stone-600 truncate">
                        {conditionText || weatherVis.shortLabelFr}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 text-[10.5px] text-stone-600 tabular-nums">
                    {typeof windSpeed === 'number' && (
                      <span className="inline-flex items-center gap-1">
                        <Wind className="w-3 h-3 text-stone-400" />
                        {windSpeed} km/h
                      </span>
                    )}
                    {typeof humidity === 'number' && (
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-sky-500" />
                        {humidity}%
                      </span>
                    )}
                  </div>

                  <p className="text-[10px] font-mono text-stone-400 tabular-nums">
                    {latitude.toFixed(5)}°, {longitude.toFixed(5)}°
                    {accuracyMeters ? ` (±${accuracyMeters}m)` : ''}
                  </p>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>

          {!compact && (
            <div className="pointer-events-none absolute bottom-3 left-3 bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-stone-700 shadow-xs">
              Cliquez n’importe où sur la carte ou déplacez le marqueur pour inspecter la météo locale
            </div>
          )}
        </div>
      </div>
    </APIProvider>
  );
};
