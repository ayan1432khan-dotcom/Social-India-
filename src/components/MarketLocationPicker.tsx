import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import { LocationCoords } from '../types';

export interface CityPreset {
  name: string;
  shortLabel: string;
  lat: number;
  lng: number;
}

export const MARKET_CITY_PRESETS: CityPreset[] = [
  { name: 'Patna, Bihar', shortLabel: 'Patna', lat: 25.5941, lng: 85.1376 },
  { name: 'Gaya, Bihar', shortLabel: 'Gaya', lat: 24.7914, lng: 85.0002 },
  { name: 'Muzaffarpur, Bihar', shortLabel: 'Muzaffarpur', lat: 26.1209, lng: 85.3647 },
  { name: 'Bihar Sharif, Bihar', shortLabel: 'Bihar Sharif', lat: 25.1982, lng: 85.5239 },
  { name: 'New Delhi, Delhi', shortLabel: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Mumbai, Maharashtra', shortLabel: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Lucknow, Uttar Pradesh', shortLabel: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Jaipur, Rajasthan', shortLabel: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Pune, Maharashtra', shortLabel: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Bengaluru, Karnataka', shortLabel: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Kolkata, West Bengal', shortLabel: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Hyderabad, Telangana', shortLabel: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Indore, Madhya Pradesh', shortLabel: 'Indore', lat: 22.7196, lng: 75.8577 },
  { name: 'Ranchi, Jharkhand', shortLabel: 'Ranchi', lat: 23.3441, lng: 85.3096 },
  { name: 'Varanasi, Uttar Pradesh', shortLabel: 'Varanasi', lat: 25.3176, lng: 82.9739 },
];

interface SearchResultItem {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
}

export function resolveInitialCoords(
  city?: string,
  savedCoords?: LocationCoords | null
): LocationCoords {
  if (savedCoords && typeof savedCoords.lat === 'number' && typeof savedCoords.lng === 'number') {
    return savedCoords;
  }
  const normalized = (city || '').trim().toLowerCase();
  if (normalized) {
    const matched = MARKET_CITY_PRESETS.find(
      (c) =>
        normalized.includes(c.shortLabel.toLowerCase()) ||
        normalized.includes(c.name.toLowerCase())
    );
    if (matched) return { lat: matched.lat, lng: matched.lng };
  }
  return { lat: 25.5941, lng: 85.1376 }; // Default: Patna, Bihar
}

export function hasPresetMatch(city?: string): boolean {
  const normalized = (city || '').trim().toLowerCase();
  if (!normalized) return false;
  return MARKET_CITY_PRESETS.some(
    (c) =>
      normalized.includes(c.shortLabel.toLowerCase()) ||
      normalized.includes(c.name.toLowerCase())
  );
}

function findNearestPresetName(lat: number, lng: number): string {
  let closest = MARKET_CITY_PRESETS[0];
  let bestDist = Infinity;
  for (const city of MARKET_CITY_PRESETS) {
    const dLat = city.lat - lat;
    const dLng = city.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      closest = city;
    }
  }
  if (bestDist < 0.35) {
    return closest.name;
  }
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'social-india-market-pin',
    html: `
      <div style="position:relative;width:32px;height:40px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 8px rgba(15,23,42,0.42));">
        <svg viewBox="0 0 24 30" width="32" height="40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 1C6.477 1 2 5.477 2 11c0 6.75 8.2 15.8 9.45 17.15a.75.75 0 0 0 1.1 0C13.8 26.8 22 17.75 22 11c0-5.523-4.477-10-10-10Z" fill="#2563eb" stroke="#ffffff" stroke-width="2"/>
          <circle cx="12" cy="11" r="4" fill="#ffffff"/>
        </svg>
      </div>
    `,
    iconSize: [32, 40],
    iconAnchor: [16, 38],
  });
}

interface MarketLocationPickerProps {
  value: string;
  coords?: LocationCoords | null;
  required?: boolean;
  onChange: (locationLabel: string, coords?: LocationCoords) => void;
}

export function MarketLocationPicker({
  value,
  coords,
  required = true,
  onChange,
}: MarketLocationPickerProps) {
  const initialCoords = useMemo(() => resolveInitialCoords(value, coords), []);
  const [markerCoords, setMarkerCoords] = useState<LocationCoords>(initialCoords);
  const [searchText, setSearchText] = useState<string>(value || '');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsResolving(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lng)}&zoom=13&addressdetails=1`,
        {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        }
      );
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('Reverse geocode failed');
      const data = await res.json();
      const addr = data?.address || {};
      const areaPart =
        addr.suburb ||
        addr.neighbourhood ||
        addr.city ||
        addr.town ||
        addr.village ||
        addr.county ||
        addr.state_district;
      const cityPart = addr.city || addr.town || addr.village || addr.state_district;
      const statePart = addr.state || addr.country;

      let formatted = '';
      if (areaPart && cityPart && areaPart !== cityPart) {
        formatted = statePart ? `${areaPart}, ${cityPart}, ${statePart}` : `${areaPart}, ${cityPart}`;
      } else if (areaPart && statePart && areaPart !== statePart) {
        formatted = `${areaPart}, ${statePart}`;
      } else {
        formatted =
          areaPart ||
          statePart ||
          data?.display_name?.split(',').slice(0, 2).join(',').trim() ||
          '';
      }

      const resolved = formatted || findNearestPresetName(lat, lng);
      setSearchText(resolved);
      onChangeRef.current(resolved, { lat, lng });
    } catch {
      const fallback = findNearestPresetName(lat, lng);
      setSearchText(fallback);
      onChangeRef.current(fallback, { lat, lng });
    } finally {
      setIsResolving(false);
    }
  }, []);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [initialCoords.lat, initialCoords.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initialCoords.lat, initialCoords.lng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      const next = { lat: Number(pos.lat.toFixed(5)), lng: Number(pos.lng.toFixed(5)) };
      setMarkerCoords(next);
      setStatusError(null);
      void reverseGeocode(next.lat, next.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = {
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      };
      marker.setLatLng([next.lat, next.lng]);
      setMarkerCoords(next);
      setStatusError(null);
      void reverseGeocode(next.lat, next.lng);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.clearTimeout(invalidateTimer);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, [initialCoords.lat, initialCoords.lng, reverseGeocode]);

  const moveMapTo = useCallback(
    (nextLat: number, nextLng: number, label?: string, zoomLevel = 12) => {
      const rounded = {
        lat: Number(nextLat.toFixed(5)),
        lng: Number(nextLng.toFixed(5)),
      };
      setMarkerCoords(rounded);
      setStatusError(null);
      if (label) {
        setSearchText(label);
        onChangeRef.current(label, rounded);
      }
      if (markerRef.current) {
        markerRef.current.setLatLng([rounded.lat, rounded.lng]);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([rounded.lat, rounded.lng], zoomLevel, {
          duration: 0.65,
        });
      }
    },
    []
  );

  const localPresetSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q || q === value.trim().toLowerCase()) return [];
    return MARKET_CITY_PRESETS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortLabel.toLowerCase().includes(q)
    ).slice(0, 4);
  }, [searchText, value]);

  const executeSearch = async () => {
    const q = searchText.trim();
    if (!q) return;

    setStatusError(null);
    setSearchResults([]);
    setShowSuggestions(true);

    const localMatches = MARKET_CITY_PRESETS.filter(
      (c) =>
        c.name.toLowerCase().includes(q.toLowerCase()) ||
        c.shortLabel.toLowerCase().includes(q.toLowerCase())
    );

    setIsSearching(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          q
        )}&limit=5&addressdetails=1`,
        {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        }
      );
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('Search failed');
      const items = (await res.json()) as Array<{
        display_name?: string;
        lat?: string;
        lon?: string;
        address?: Record<string, string>;
      }>;

      const mapped: SearchResultItem[] = items
        .map((item) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
          const addr = item.address || {};
          const cityPart =
            addr.suburb ||
            addr.neighbourhood ||
            addr.city ||
            addr.town ||
            addr.village ||
            addr.state_district ||
            addr.state ||
            item.display_name?.split(',')[0]?.trim() ||
            q;
          const statePart = addr.state || addr.country || '';
          const shortName =
            statePart && statePart !== cityPart ? `${cityPart}, ${statePart}` : cityPart;
          return {
            displayName: item.display_name || shortName,
            shortName,
            lat,
            lng,
          };
        })
        .filter((x): x is SearchResultItem => x !== null);

      if (mapped.length > 0) {
        setSearchResults(mapped);
        moveMapTo(mapped[0].lat, mapped[0].lng, mapped[0].shortName, 13);
        return;
      }
      if (localMatches.length > 0) {
        const first = localMatches[0];
        moveMapTo(first.lat, first.lng, first.name, 12);
        return;
      }
      setStatusError('No matching location found. Try another city or drag the map pin.');
    } catch {
      if (localMatches.length > 0) {
        const first = localMatches[0];
        moveMapTo(first.lat, first.lng, first.name, 12);
      } else {
        setStatusError('Could not search location right now. You can drag the map pin directly.');
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void executeSearch();
    }
  };

  const handleUseCurrentLocation = () => {
    setStatusError(null);
    setSearchResults([]);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusError('GPS location is not available on this device.');
      return;
    }

    setIsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setIsDetecting(false);
        moveMapTo(lat, lng, undefined, 13);
        void reverseGeocode(lat, lng);
      },
      (err) => {
        setIsDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setStatusError('Location permission denied. Search a city or tap the map.');
        } else {
          setStatusError('Unable to detect GPS location. Try searching your city.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const hasSuggestions =
    showSuggestions && (searchResults.length > 1 || localPresetSuggestions.length > 0);

  return (
    <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="mkItemLocationSearch"
          className="text-xs font-bold text-slate-800 dark:text-[#E4E6EB]"
        >
          Item Location
          {required && (
            <span className="ml-1 text-red-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isDetecting}
          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
        >
          {isDetecting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : (
            <Navigation className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isDetecting ? 'Detecting...' : 'Use Current Location'}</span>
        </button>
      </div>

      {/* Location Search Bar & Dismissible Autocomplete Dropdown */}
      <div className={`relative ${hasSuggestions ? 'z-[450]' : ''}`}>
        {hasSuggestions && (
          <div
            aria-hidden="true"
            data-overlay-backdrop="true"
            data-no-tab-swipe="true"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowSuggestions(false);
            }}
            className="fixed inset-0 z-[440] bg-transparent"
          />
        )}

        <div className="relative z-[450] flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="mkItemLocationSearch"
              type="text"
              value={searchText}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                const nextVal = e.target.value;
                setSearchText(nextVal);
                setShowSuggestions(true);
                onChange(nextVal, markerCoords);
                if (statusError) setStatusError(null);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Search city, area, or neighborhood..."
              className="w-full min-h-[42px] pl-9 pr-8 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-zinc-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText('');
                  setSearchResults([]);
                  setShowSuggestions(false);
                  onChange('', markerCoords);
                }}
                aria-label="Clear location"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => void executeSearch()}
            disabled={isSearching || !searchText.trim()}
            aria-label="Search location on map"
            className="min-h-[42px] px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-[#1B1B1F] dark:hover:bg-[#2A2A30] border border-zinc-200 dark:border-[#242429] text-zinc-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Find</span>
          </button>
        </div>

        {/* Autocomplete Suggestions (API results or Quick Indian City Presets) */}
        {hasSuggestions && (
          <div
            data-overlay-popup="true"
            className="absolute left-0 right-0 top-full mt-1.5 z-[450] rounded-xl border border-zinc-300 dark:border-[#303038] bg-white dark:bg-[#1B1B1F] shadow-lg divide-y divide-zinc-200/70 dark:divide-[#2A2A30] overflow-hidden max-h-36 overflow-y-auto"
          >
            {searchResults.length > 1
              ? searchResults.map((item, idx) => (
                  <button
                    key={`${item.lat}-${item.lng}-${idx}`}
                    type="button"
                    onClick={() => {
                      moveMapTo(item.lat, item.lng, item.shortName, 13);
                      setSearchResults([]);
                      setShowSuggestions(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-[#111113] flex items-center gap-2 text-xs text-slate-700 dark:text-[#E4E6EB] cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">{item.displayName}</span>
                  </button>
                ))
              : localPresetSuggestions.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      moveMapTo(preset.lat, preset.lng, preset.name, 12);
                      setSearchResults([]);
                      setShowSuggestions(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-[#111113] flex items-center gap-2 text-xs text-slate-700 dark:text-[#E4E6EB] cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">{preset.name}</span>
                  </button>
                ))}
          </div>
        )}
      </div>

      {/* Interactive Map Preview Box */}
      <div className="relative h-40 rounded-xl overflow-hidden border border-zinc-200 dark:border-[#242429] bg-slate-100 dark:bg-[#1B1B1F]">
        <div ref={mapContainerRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-2 left-2 z-[400] px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#111113]/90 border border-zinc-200/80 dark:border-zinc-700 text-[10px] font-medium text-zinc-600 dark:text-zinc-300 shadow-xs">
          Tap or drag pin to adjust
        </div>
      </div>

      {statusError && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {statusError}
        </p>
      )}

      {/* Selected Location Summary */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-[#E4E6EB] font-medium min-w-0">
          <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="truncate">
            <span className="text-slate-500 dark:text-[#B0B3B8] font-normal">Selected: </span>
            {isResolving ? 'Resolving address...' : value.trim() || 'Tap map or search city'}
          </span>
        </span>
        <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 tabular-nums shrink-0">
          {markerCoords.lat.toFixed(3)}, {markerCoords.lng.toFixed(3)}
        </span>
      </div>
    </div>
  );
}

interface MarketItemMapPreviewProps {
  city: string;
  coords?: LocationCoords | null;
}

export function MarketItemMapPreview({ city, coords }: MarketItemMapPreviewProps) {
  const initialCoords = useMemo(() => resolveInitialCoords(city, coords), [city, coords]);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [initialCoords.lat, initialCoords.lng],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initialCoords.lat, initialCoords.lng], {
      icon: createPinIcon(),
    }).addTo(map);

    mapInstanceRef.current = map;
    markerRef.current = marker;

    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.clearTimeout(invalidateTimer);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
      marker.setLatLng([coords.lat, coords.lng]);
      map.setView([coords.lat, coords.lng], 13);
      return;
    }

    if (hasPresetMatch(city)) {
      const matched = resolveInitialCoords(city);
      marker.setLatLng([matched.lat, matched.lng]);
      map.setView([matched.lat, matched.lng], 12);
      return;
    }

    const q = city.trim();
    if (!q) return;

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);

    void fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    )
      .then((res) => (res.ok ? res.json() : []))
      .then((items: Array<{ lat?: string; lon?: string }>) => {
        if (cancelled || !Array.isArray(items) || items.length === 0) return;
        const lat = Number(items[0].lat);
        const lng = Number(items[0].lon);
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          marker.setLatLng([lat, lng]);
          map.setView([lat, lng], 12);
        }
      })
      .catch(() => {
        // Ignore network errors; fallback pin remains visible
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [city, coords]);

  return (
    <div className="relative h-36 rounded-xl overflow-hidden border border-zinc-200 dark:border-[#242429] bg-slate-100 dark:bg-[#1B1B1F]">
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
}

