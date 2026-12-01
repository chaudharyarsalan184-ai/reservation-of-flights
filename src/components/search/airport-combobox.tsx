'use client';

import { clsx } from 'clsx';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';
import type { LocationSuggestion } from '@/lib/api/types';
import { findAirport, searchAirports } from '@/lib/search/airports';

export interface AirportValue {
  iata: string;
  city: string;
  name: string;
}

export function airportValue(iata?: string | null): AirportValue | null {
  if (!iata) return null;
  const a = findAirport(iata);
  return a
    ? { iata: a.iata, city: a.city, name: a.name }
    : { iata: iata.toUpperCase(), city: iata.toUpperCase(), name: '' };
}

const label = (v: AirportValue) => `${v.city} (${v.iata})`;

/**
 * Accessible airport autocomplete (WAI-ARIA combobox with listbox popup).
 * Searches the 182-airport index instantly in the browser by city, airport name or IATA code.
 * Keyboard: ArrowUp/Down to move, Enter to choose, Escape to close.
 */
export function AirportCombobox({
  label: fieldLabel,
  icon,
  value,
  onChange,
  error,
  placeholder = 'City or airport',
  autoFocus,
}: {
  label: string;
  icon: IconName;
  value: AirportValue | null;
  onChange: (v: AirportValue | null) => void;
  error?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null); // null = showing the selected value
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results: LocationSuggestion[] = useMemo(
    () => (query ? searchAirports(query, 8) : []),
    [query],
  );
  const showList = open && query !== null && query.trim().length >= 2;

  function choose(r: LocationSuggestion) {
    onChange({ iata: r.iata, city: r.city, name: r.name });
    setQuery(null);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && showList && results[active]) {
      e.preventDefault();
      choose(results[active]!);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery(null);
    }
  }

  const display = query ?? (value ? label(value) : '');

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-fg">
        {fieldLabel}
      </label>
      <div className="relative">
        <Icon
          name={icon}
          size={20}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-subtle"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${id}-opt-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={display}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={(e) => {
            // Select the current text so typing replaces it.
            e.currentTarget.select();
          }}
          onBlur={() => {
            // Delay so a click on an option registers first.
            setTimeout(() => {
              setOpen(false);
              if (query !== null) {
                const exact = query.trim().length === 3 ? findAirport(query.trim()) : null;
                if (exact) onChange({ iata: exact.iata, city: exact.city, name: exact.name });
                setQuery(null);
              }
            }, 120);
          }}
          onKeyDown={onKeyDown}
          className={clsx(
            'block min-h-12 w-full rounded-[var(--radius-control)] border bg-surface pr-3 pl-11 text-base font-medium text-fg',
            'placeholder:font-normal placeholder:text-fg-subtle focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none',
            error ? 'border-danger-600' : 'border-border-strong hover:border-ink-500',
          )}
        />
      </div>
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${fieldLabel} suggestions`}
          className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-80 overflow-y-auto rounded-2xl border border-border bg-surface p-1.5 shadow-raised"
        >
          {results.length ? (
            results.map((r, i) => (
              <li
                key={r.iata}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
                onMouseEnter={() => setActive(i)}
                className={clsx(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2',
                  i === active ? 'bg-primary-soft' : 'hover:bg-bg-subtle',
                )}
              >
                <Icon name="plane" size={18} className="shrink-0 text-fg-subtle" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-fg">
                    {r.city}, {r.country}
                  </span>
                  <span className="block truncate text-sm text-fg-muted">{r.name}</span>
                </span>
                <span className="font-mono text-sm font-bold text-primary">{r.iata}</span>
              </li>
            ))
          ) : (
            <li
              className="px-3 py-3 text-sm text-fg-muted"
              role="option"
              aria-selected={false}
              aria-disabled
            >
              No airports match &ldquo;{query}&rdquo;. Try a city name or 3-letter code.
            </li>
          )}
        </ul>
      ) : null}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
