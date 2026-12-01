import { AIRPORT_INDEX } from '@content/airport-index';
import { Field, Input, Select } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import { buttonClasses } from '@/components/ui/button';
import { CABINS, CABIN_LABELS } from '@/lib/search/params';
import { cn } from '@/lib/cn';
import { AIRPORTS, CITIES } from '@/lib/catalog';

// Suggestions limited to airports our routes and guides cover; the Phase 5 widget searches all 182.
const SUGGESTED = new Set([...CITIES.flatMap((c) => c.airports), ...AIRPORTS.map((a) => a.iata)]);
const SUGGESTIONS = AIRPORT_INDEX.filter((a) => SUGGESTED.has(a.iata));

/**
 * Server-rendered search form: a plain GET to /search/ with the canonical parameter names,
 * so it works without JavaScript and prefilled routes are crawlable. The interactive widget
 * (autocomplete, date-range picker, passenger mix) replaces it in Phase 5.
 */
export function QuickSearchForm({
  from,
  to,
  title = 'Search flights',
  className,
  id = 'flight-search',
}: {
  from?: string;
  to?: string;
  title?: string;
  className?: string;
  id?: string;
}) {
  const listId = `${id}-airports`;
  return (
    <form
      id={id}
      action="/search/"
      method="get"
      className={cn(
        'rounded-[var(--radius-card)] bg-surface p-5 text-fg shadow-raised sm:p-6',
        className,
      )}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className="font-display text-xl font-bold">
        {title}
      </h2>
      <fieldset className="mt-4 flex gap-2">
        <legend className="sr-only">Trip type</legend>
        {[
          { value: 'round', label: 'Round trip' },
          { value: 'oneway', label: 'One way' },
        ].map((t) => (
          <label
            key={t.value}
            className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border-strong px-4 text-sm font-semibold has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary"
          >
            <input
              type="radio"
              name="trip"
              value={t.value}
              defaultChecked={t.value === 'round'}
              className="sr-only"
            />
            {t.label}
          </label>
        ))}
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="From" hint="City or 3-letter airport code" required>
          {(p) => (
            <Input
              {...p}
              name="from"
              defaultValue={from}
              list={listId}
              required
              autoComplete="off"
              pattern="[A-Za-z]{3}"
              title="3-letter airport code, e.g. JFK"
              placeholder="e.g. JFK"
              className="uppercase placeholder:normal-case"
            />
          )}
        </Field>
        <Field label="To" hint="City or 3-letter airport code" required>
          {(p) => (
            <Input
              {...p}
              name="to"
              defaultValue={to}
              list={listId}
              required
              autoComplete="off"
              pattern="[A-Za-z]{3}"
              title="3-letter airport code, e.g. LHR"
              placeholder="e.g. LHR"
              className="uppercase placeholder:normal-case"
            />
          )}
        </Field>
        <Field label="Depart" required>
          {(p) => <Input {...p} type="date" name="depart" required />}
        </Field>
        <Field label="Return" hint="Leave empty for one way">
          {(p) => <Input {...p} type="date" name="return" />}
        </Field>
        <Field label="Adults">
          {(p) => (
            <Select {...p} name="adults" defaultValue="1">
              {Array.from({ length: 9 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} adult{i ? 's' : ''}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Cabin">
          {(p) => (
            <Select {...p} name="cabin" defaultValue="economy">
              {CABINS.map((c) => (
                <option key={c} value={c}>
                  {CABIN_LABELS[c]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <button type="submit" className={buttonClasses('cta', 'lg', 'mt-5 w-full')}>
        <Icon name="search" /> Search flights
      </button>

      <datalist id={listId}>
        {SUGGESTIONS.map((a) => (
          <option key={a.iata} value={a.iata}>
            {a.city} – {a.name} ({a.iata})
          </option>
        ))}
      </datalist>
    </form>
  );
}
