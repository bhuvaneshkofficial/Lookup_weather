import { useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import type { LocationSuggestion } from '../types/weather.ts';
import { isSameCity, matchIndianCities } from '../utils/indianCities.ts';

interface LocationSearchProps {
  onSelectLocation: (query: string) => void;
  onUseCurrentLocation: () => void;
  isLocating: boolean;
  quickCities: string[];
  activeCityName?: string;
}

export function LocationSearch({
  onSelectLocation,
  onUseCurrentLocation,
  isLocating,
  quickCities,
  activeCityName,
}: LocationSearchProps) {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<LocationSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      setRemoteSuggestions([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/locations?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setRemoteSuggestions([]);
          return;
        }
        const data = (await res.json()) as { suggestions?: LocationSuggestion[] };
        setRemoteSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        setActiveIndex(-1);
      } catch {
        if (!controller.signal.aborted) {
          setRemoteSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [inputValue]);

  const showQuickList = inputValue.trim().length < 2;
  const localMatches = showQuickList ? [] : matchIndianCities(inputValue);

  const mergedSuggestions: LocationSuggestion[] = (() => {
    const out: LocationSuggestion[] = [];
    const seen = new Set<string>();
    for (const item of [...localMatches, ...remoteSuggestions]) {
      const key = `${item.name.toLowerCase()}-${item.country.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out.slice(0, 6);
  })();

  const visibleItems: Array<{ key: string; label: string; sub?: string; query: string }> = showQuickList
    ? quickCities.map((city) => ({
        key: `quick-${city}`,
        label: city,
        sub: activeCityName && isSameCity(activeCityName, city) ? 'Current' : 'India',
        query: city,
      }))
    : mergedSuggestions.map((s) => ({
        key: s.id,
        label: s.name,
        sub: [s.region, s.country].filter(Boolean).join(', '),
        query: s.country === 'India' ? `${s.name}, India` : s.label,
      }));

  const submitQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    onSelectLocation(trimmed);
    setInputValue('');
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (activeIndex >= 0 && visibleItems[activeIndex]) {
      submitQuery(visibleItems[activeIndex].query);
      return;
    }
    if (localMatches.length > 0 && inputValue.trim().length <= 4) {
      submitQuery(`${localMatches[0].name}, India`);
      return;
    }
    if (inputValue.trim().length > 0) {
      submitQuery(inputValue);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (visibleItems.length ? (prev + 1) % visibleItems.length : -1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (visibleItems.length ? (prev - 1 + visibleItems.length) % visibleItems.length : -1));
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full min-w-0 sm:flex-1 sm:min-w-[220px] sm:max-w-md">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="flex items-center min-h-[44px] bg-white/92 backdrop-blur-xl border border-[#CBE0FC] rounded-full px-4 py-1.5 shadow-[0_8px_24px_-10px_rgba(22,74,175,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 transition-all duration-150"
      >
        <Search className="w-4 h-4 text-[#2C5FB8] shrink-0 mr-2.5" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label="Search city or location"
          placeholder="Search city (e.g. Bengaluru, Vellore)..."
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls="city-suggestions"
          className="w-full min-w-0 bg-transparent border-0 py-1 text-sm text-on-surface placeholder:text-on-surface-variant/85 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {inputValue && (
          <button
            type="button"
            onClick={() => {
              setInputValue('');
              setRemoteSuggestions([]);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-primary hover:bg-[#EAF2FF] transition-colors shrink-0 mr-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onUseCurrentLocation}
          disabled={isLocating}
          aria-label="Use current location"
          title="Use current location"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#1A4DB0] bg-[#EDF4FF] hover:bg-[#DCEAFF] transition-colors duration-150 disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {isLocating ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </form>

      {isOpen && (
        <div
          id="city-suggestions"
          role="listbox"
          aria-label="Suggested locations"
          className="absolute left-0 right-0 mt-2 bg-white/95 backdrop-blur-2xl border border-[#CBE0FC] rounded-2xl p-2 shadow-[0_20px_48px_-14px_rgba(11,37,89,0.22),0_4px_12px_rgba(11,37,89,0.06)] z-30"
        >
          <div className="px-3 py-1.5 text-xs font-medium text-on-surface-variant">
            {showQuickList
              ? 'Popular Indian cities'
              : isSearching && localMatches.length === 0
                ? 'Searching locations…'
                : 'Matching locations'}
          </div>

          {!showQuickList && !isSearching && visibleItems.length === 0 ? (
            <button
              type="button"
              onClick={() => submitQuery(inputValue)}
              className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm text-on-surface hover:bg-[#EDF4FF] transition-colors cursor-pointer"
            >
              <span className="truncate">Look up “{inputValue.trim()}”</span>
              <span className="text-xs text-accent font-semibold whitespace-nowrap shrink-0">Search</span>
            </button>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {visibleItems.map((item, idx) => (
                <li key={item.key} role="option" aria-selected={activeIndex === idx}>
                  <button
                    type="button"
                    onClick={() => submitQuery(item.query)}
                    className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      activeIndex === idx
                        ? 'bg-gradient-to-r from-[#E4EFFF] to-[#EEF5FF] text-primary'
                        : 'text-on-surface hover:bg-[#F0F6FF]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                      <span className="font-medium truncate">{item.label}</span>
                    </span>
                    {item.sub && (
                      <span className="text-xs text-on-surface-variant truncate max-w-[170px] shrink-0">
                        {item.sub}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
