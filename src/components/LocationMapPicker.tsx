import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LocationCoords } from '../types';

interface CityPreset {
  name: string;
  shortLabel: string;
  lat: number;
  lng: number;
}

const INDIAN_CITY_PRESETS: CityPreset[] = [
  { name: 'Patna, Bihar', shortLabel: 'Patna', lat: 25.5941, lng: 85.1376 },
  { name: 'Gaya, Bihar', shortLabel: 'Gaya', lat: 24.7914, lng: 85.0002 },
  { name: 'Muzaffarpur, Bihar', shortLabel: 'Muzaffarpur', lat: 26.1209, lng: 85.3647 },
  { name: 'Bihar Sharif, Bihar', shortLabel: 'Bihar', lat: 25.1982, lng: 85.5239 },
  { name: 'New Delhi, Delhi', shortLabel: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Mumbai, Maharashtra', shortLabel: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Lucknow, Uttar Pradesh', shortLabel: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { name: 'Jaipur, Rajasthan', shortLabel: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { name: 'Pune, Maharashtra', shortLabel: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Bengaluru, Karnataka', shortLabel: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Kolkata, West Bengal', shortLabel: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Hyderabad, Telangana', shortLabel: 'Hyderabad', lat: 17.385, lng: 78.4867 },
];

interface SearchResultItem {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
}

function findInitialCoords(city?: string, savedCoords?: LocationCoords | null): LocationCoords {
  if (savedCoords && typeof savedCoords.lat === 'number' && typeof savedCoords.lng === 'number') {
    return savedCoords;
  }
  const normalized = (city || '').toLowerCase();
  const matched = INDIAN_CITY_PRESETS.find(
    (c) =>
      normalized.includes(c.shortLabel.toLowerCase()) ||
      normalized.includes(c.name.toLowerCase())
  );
  return matched ? { lat: matched.lat, lng: matched.lng } : { lat: 25.5941, lng: 85.1376 };
}

function findNearestPresetName(lat: number, lng: number): string {
  let closest = INDIAN_CITY_PRESETS[0];
  let bestDist = Infinity;
  for (const city of INDIAN_CITY_PRESETS) {
    const dLat = city.lat - lat;
    const dLng = city.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      closest = city;
    }
  }
  if (bestDist < 0.25) {
    return closest.name;
  }
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'social-india-map-pin',
    html: `
      <div style="position:relative;width:34px;height:42px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 8px rgba(15,23,42,0.45));">
        <svg viewBox="0 0 24 30" width="34" height="42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 1C6.477 1 2 5.477 2 11c0 6.75 8.2 15.8 9.45 17.15a.75.75 0 0 0 1.1 0C13.8 26.8 22 17.75 22 11c0-5.523-4.477-10-10-10Z" fill="var(--theme-base, #2563eb)" stroke="#ffffff" stroke-width="2"/>
          <circle cx="12" cy="11" r="4" fill="#ffffff"/>
        </svg>
      </div>
    `,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}

interface LocationMapPickerProps {
  currentCity?: string;
  currentCoords?: LocationCoords | null;
  onSaveLocation: (cityName: string, coords: LocationCoords) => void;
}

export function LocationMapPicker({
  currentCity,
  currentCoords,
  onSaveLocation,
}: LocationMapPickerProps) {
  const { t } = useLanguage();
  const initialCoords = findInitialCoords(currentCity, currentCoords);
  const [coords, setCoords] = useState<LocationCoords>(initialCoords);
  const [selectedLabel, setSelectedLabel] = useState<string>(currentCity || 'Patna, Bihar');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsResolvingAddress(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lng)}&zoom=12&addressdetails=1`,
        {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        }
      );
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('Reverse geocode failed');
      const data = await res.json();
      const addr = data?.address || {};
      const cityPart =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.suburb ||
        addr.county ||
        addr.state_district;
      const statePart = addr.state || addr.country;
      const formatted =
        cityPart && statePart && cityPart !== statePart
          ? `${cityPart}, ${statePart}`
          : cityPart || statePart || data?.display_name?.split(',').slice(0, 2).join(',').trim();
      setSelectedLabel(formatted || findNearestPresetName(lat, lng));
    } catch {
      setSelectedLabel(findNearestPresetName(lat, lng));
    } finally {
      setIsResolvingAddress(false);
    }
  }, []);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [initialCoords.lat, initialCoords.lng],
      zoom: 11,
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
      setCoords(next);
      setStatusError(null);
      setSavedNotice(false);
      void reverseGeocode(next.lat, next.lng);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = {
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
      };
      marker.setLatLng([next.lat, next.lng]);
      setCoords(next);
      setStatusError(null);
      setSavedNotice(false);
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
    // Initialize map once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveMapTo = useCallback(
    (nextLat: number, nextLng: number, label?: string, zoomLevel = 12) => {
      const rounded = {
        lat: Number(nextLat.toFixed(5)),
        lng: Number(nextLng.toFixed(5)),
      };
      setCoords(rounded);
      setStatusError(null);
      setSavedNotice(false);
      if (label) {
        setSelectedLabel(label);
      }
      if (markerRef.current) {
        markerRef.current.setLatLng([rounded.lat, rounded.lng]);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo([rounded.lat, rounded.lng], zoomLevel, {
          duration: 0.7,
        });
      }
    },
    []
  );

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setStatusError(null);
    setSearchResults([]);

    // Instant match on curated Indian cities first
    const localMatches = INDIAN_CITY_PRESETS.filter(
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
        moveMapTo(mapped[0].lat, mapped[0].lng, mapped[0].shortName, 12);
        return;
      }
      if (localMatches.length > 0) {
        const first = localMatches[0];
        moveMapTo(first.lat, first.lng, first.name, 12);
        return;
      }
      setStatusError(t.profile.locationPicker.noResultsFound);
    } catch {
      if (localMatches.length > 0) {
        const first = localMatches[0];
        moveMapTo(first.lat, first.lng, first.name, 12);
      } else {
        setStatusError(t.profile.locationPicker.noResultsFound);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleDetectGps = () => {
    setStatusError(null);
    setSavedNotice(false);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusError(t.profile.locationPicker.gpsErrorUnavailable);
      return;
    }

    setIsDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setIsDetectingGps(false);
        moveMapTo(lat, lng, undefined, 13);
        void reverseGeocode(lat, lng);
      },
      (err) => {
        setIsDetectingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setStatusError(t.profile.locationPicker.gpsErrorPermission);
        } else {
          setStatusError(t.profile.locationPicker.gpsErrorUnavailable);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSave = () => {
    const cleanLabel = selectedLabel.trim() || findNearestPresetName(coords.lat, coords.lng);
    onSaveLocation(cleanLabel, coords);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3200);
  };

  return (
    <div className="space-y-3">
      {/* Search Bar + GPS Detect */}
      <div className="flex flex-col sm:flex-row gap-2">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.profile.locationPicker.searchPlaceholder}
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
          >
            {isSearching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>{t.profile.locationPicker.searchBtn}</span>
          </button>
        </form>

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={isDetectingGps}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
        >
          {isDetectingGps ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-theme-accent" />
          ) : (
            <Navigation className="w-3.5 h-3.5 text-theme-accent" />
          )}
          <span>
            {isDetectingGps
              ? t.profile.locationPicker.detectingGps
              : t.profile.locationPicker.detectGpsBtn}
          </span>
        </button>
      </div>

      {/* Search Results Dropdown List */}
      {searchResults.length > 1 && (
        <div className="rounded-xl border border-slate-200 dark:border-[#242429] bg-slate-50 dark:bg-[#1B1B1F] divide-y divide-slate-200/70 dark:divide-[#2A2A30] overflow-hidden">
          {searchResults.map((item, idx) => (
            <button
              key={`${item.lat}-${item.lng}-${idx}`}
              type="button"
              onClick={() => {
                moveMapTo(item.lat, item.lng, item.shortName, 13);
                setSearchResults([]);
              }}
              className="w-full px-3 py-2 text-left hover:bg-white dark:hover:bg-[#111113] flex items-center gap-2 text-xs text-slate-700 dark:text-[#E4E6EB] cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-theme-accent shrink-0" />
              <span className="truncate">{item.displayName}</span>
            </button>
          ))}
        </div>
      )}

      {/* Quick Indian Cities */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8] mr-1">
          {t.profile.locationPicker.quickCitiesLabel}
        </span>
        {INDIAN_CITY_PRESETS.slice(0, 7).map((preset) => {
          const isMatched =
            selectedLabel.toLowerCase().includes(preset.shortLabel.toLowerCase());
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => moveMapTo(preset.lat, preset.lng, preset.name, 12)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                isMatched
                  ? 'btn-royal-glow'
                  : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
              }`}
            >
              {preset.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Interactive Leaflet Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-slate-100 dark:bg-[#000000]">
        <div ref={mapContainerRef} className="w-full h-56 sm:h-64" />
        <div className="px-3 py-1.5 bg-white/95 dark:bg-[#111113]/95 border-t border-slate-200/80 dark:border-[#242429] flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#B0B3B8]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Compass className="w-3.5 h-3.5 text-theme-accent shrink-0" />
            <span className="truncate">{t.profile.locationPicker.dragPinHint}</span>
          </span>
          <span className="tabular-nums shrink-0 font-mono text-[10px]">
            {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
          </span>
        </div>
      </div>

      {statusError && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {statusError}
        </p>
      )}

      {/* Selected Location Editor & Save Button */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#242429] space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="mapSelectedLocation"
              className="block text-[11px] font-semibold text-slate-500 dark:text-[#B0B3B8] mb-1"
            >
              {t.profile.locationPicker.selectedAddressLabel}
              {isResolvingAddress ? ' ...' : ''}
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-theme-accent absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="mapSelectedLocation"
                type="text"
                value={selectedLabel}
                onChange={(e) => setSelectedLabel(e.target.value)}
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="min-h-[40px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{t.profile.locationPicker.saveLocationBtn}</span>
          </button>
        </div>

        {savedNotice && (
          <div
            role="status"
            className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.profile.locationPicker.savedLocationToast}</span>
          </div>
        )}
      </div>
    </div>
  );
}
