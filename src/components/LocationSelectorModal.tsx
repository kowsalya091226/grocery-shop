import { useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { CHENNAI_AREAS } from '../data/initialCatalog';
import { useCatalog } from '../context/CatalogContext';

interface LocationSelectorModalProps {
  open: boolean;
  onClose: () => void;
}

interface GeocodeCandidate {
  displayName: string;
  area: string;
  lat: number;
  lng: number;
}

export function LocationSelectorModal({ open, onClose }: LocationSelectorModalProps) {
  const {
    customerLocation,
    setCustomerLocation,
    radiusKm,
    setRadiusKm,
    detectBrowserLocation,
    locationDetecting,
    locationError,
  } = useCatalog();

  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<GeocodeCandidate[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queryText.trim().length < 2) {
      setSearchError('Enter at least 2 characters for a Chennai street, area, or pincode.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(queryText.trim())}`);
      const data = (await res.json()) as { results?: GeocodeCandidate[]; error?: string };
      if (!res.ok) {
        setSearchError(data.error || 'Could not search Chennai locations.');
      } else {
        setResults(data.results || []);
        if (!data.results || data.results.length === 0) {
          setSearchError('No matching Chennai locations found. Try selecting a locality below.');
        }
      }
    } catch {
      setSearchError('Location search service unavailable. Please pick a Chennai locality below.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseGPS = async () => {
    try {
      await detectBrowserLocation();
      onClose();
    } catch {
      // Error surfaced cleanly via locationError
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Choose Your Chennai Location</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Current: {customerLocation.label} · Radius {radiusKm} km
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location modal"
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <button
            type="button"
            onClick={handleUseGPS}
            disabled={locationDetecting}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
            <span>{locationDetecting ? 'Detecting GPS Location...' : 'Use Browser GPS Location'}</span>
          </button>

          {locationError && (
            <p className="text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
              {locationError}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Search Radius (km)
            </label>
            <div className="flex flex-wrap gap-2">
              {[3, 5, 10, 15, 25].map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setRadiusKm(km)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    radiusKm === km
                      ? 'bg-green-600 border-green-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSearch} className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Search Chennai Area, Street, or Pincode
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="e.g., T. Nagar, Adyar, 600042"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </div>
            {searchError && <p className="text-xs text-orange-700">{searchError}</p>}
          </form>

          {results.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">Search Results</p>
              {results.map((item, idx) => (
                <button
                  key={`${item.lat}-${item.lng}-${idx}`}
                  type="button"
                  onClick={() => {
                    setCustomerLocation({
                      label: `${item.area}, Chennai`,
                      lat: item.lat,
                      lng: item.lng,
                      source: 'manual',
                    });
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-green-500 hover:bg-green-50/50 text-xs text-slate-700 flex items-start gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                  <span>{item.displayName}</span>
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Popular Chennai Localities</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHENNAI_AREAS.map((area) => (
                <button
                  key={area.name}
                  type="button"
                  onClick={() => {
                    setCustomerLocation({
                      label: `${area.name}, Chennai`,
                      lat: area.lat,
                      lng: area.lng,
                      source: 'manual',
                    });
                    onClose();
                  }}
                  className="text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-green-600 hover:bg-green-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  <span className="block font-semibold">{area.name}</span>
                  <span className="text-slate-500">{area.pincode}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
