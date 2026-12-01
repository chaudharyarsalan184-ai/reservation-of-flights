'use client';

import * as Popover from '@radix-ui/react-popover';
import { clsx } from 'clsx';
import { useId } from 'react';
import { Icon } from '@/components/ui/icon';
import { CABINS, CABIN_LABELS, type Cabin } from '@/lib/search/params';

export interface Travelers {
  adults: number;
  children: number;
  infants: number;
  cabin: Cabin;
}

const MAX_SEATED = 9;

export function travelersSummary(t: Travelers) {
  const parts = [`${t.adults} adult${t.adults > 1 ? 's' : ''}`];
  if (t.children) parts.push(`${t.children} child${t.children > 1 ? 'ren' : ''}`);
  if (t.infants) parts.push(`${t.infants} infant${t.infants > 1 ? 's' : ''}`);
  return `${parts.join(', ')} · ${CABIN_LABELS[t.cabin]}`;
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const id = label.toLowerCase().replace(/\W+/g, '-');
  return (
    <div
      className="flex items-center justify-between gap-4 py-3"
      role="group"
      aria-labelledby={`${id}-label`}
    >
      <div>
        <p id={`${id}-label`} className="font-semibold">
          {label}
        </p>
        <p className="text-sm text-fg-muted">{hint}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="grid size-11 place-items-center rounded-full border border-border-strong text-lg font-bold hover:border-primary hover:text-primary disabled:opacity-30"
        >
          −
        </button>
        <output
          aria-live="polite"
          className="w-6 text-center font-display text-lg font-bold tabular-nums"
        >
          {value}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="grid size-11 place-items-center rounded-full border border-border-strong text-lg font-bold hover:border-primary hover:text-primary disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>
  );
}

/** Passengers and cabin. Enforces max 9 seated travelers and one lap infant per adult. */
export function TravelersPicker({
  value,
  onChange,
}: {
  value: Travelers;
  onChange: (v: Travelers) => void;
}) {
  const uid = useId();
  const seated = value.adults + value.children;
  const set = (patch: Partial<Travelers>) => {
    const next = { ...value, ...patch };
    if (next.infants > next.adults) next.infants = next.adults;
    onChange(next);
  };

  return (
    <div className="min-w-0">
      <span id={`${uid}-label`} className="mb-1.5 block text-sm font-semibold text-fg">
        Travelers and cabin
      </span>
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-labelledby={`${uid}-label ${uid}-value`}
            className="flex min-h-12 w-full items-center gap-2.5 rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 text-left text-base hover:border-ink-500 data-[state=open]:border-primary data-[state=open]:ring-4 data-[state=open]:ring-primary/15"
          >
            <Icon name="users" size={20} className="shrink-0 text-fg-subtle" />
            <span id={`${uid}-value`} className="min-w-0 flex-1 truncate font-medium">
              {travelersSummary(value)}
            </span>
            <Icon name="chevron-down" size={18} className="shrink-0 text-fg-subtle" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={8}
            collisionPadding={12}
            className="z-50 max-h-[var(--radix-popover-content-available-height)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-raised outline-none data-[state=open]:animate-menu-in"
            aria-label="Travelers and cabin"
          >
            <div className="divide-y divide-border">
              <Stepper
                label="Adults"
                hint="12+ years"
                value={value.adults}
                min={1}
                max={MAX_SEATED - value.children}
                onChange={(adults) => set({ adults })}
              />
              <Stepper
                label="Children"
                hint="2–11 years"
                value={value.children}
                min={0}
                max={MAX_SEATED - value.adults}
                onChange={(children) => set({ children })}
              />
              <Stepper
                label="Infants"
                hint="Under 2, on lap"
                value={value.infants}
                min={0}
                max={value.adults}
                onChange={(infants) => set({ infants })}
              />
            </div>
            {seated >= MAX_SEATED ? (
              <p className="mt-2 text-sm text-fg-muted">
                For groups of 10 or more, contact us for a group fare.
              </p>
            ) : null}
            <fieldset className="mt-4 border-t border-border pt-4">
              <legend className="mb-2 font-semibold">Cabin</legend>
              <div className="grid grid-cols-2 gap-2">
                {CABINS.map((c) => (
                  <label
                    key={c}
                    className={clsx(
                      'flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-center text-sm font-semibold',
                      value.cabin === c
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border-strong hover:border-primary',
                    )}
                  >
                    <input
                      type="radio"
                      name="cabin-choice"
                      value={c}
                      checked={value.cabin === c}
                      onChange={() => set({ cabin: c })}
                      className="sr-only"
                    />
                    {CABIN_LABELS[c]}
                  </label>
                ))}
              </div>
              {value.cabin !== 'economy' ? (
                <p className="mt-3 text-sm text-fg-muted">
                  Online prices are for economy. For {CABIN_LABELS[value.cabin].toLowerCase()}, an
                  agent will quote you by phone.
                </p>
              ) : null}
            </fieldset>
            <Popover.Close className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary font-semibold text-primary-fg hover:bg-primary-hover">
              Done
            </Popover.Close>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
