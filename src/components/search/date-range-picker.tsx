'use client';

import * as Popover from '@radix-ui/react-popover';
import { clsx } from 'clsx';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import {
  addDays,
  addMonths,
  fromIso,
  localToday,
  longDate,
  monthLabel,
  monthWeeks,
  shortDate,
} from '@/lib/dates';

const MAX_AHEAD_DAYS = 330; // airlines publish schedules ~11 months ahead
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * Depart/return date picker. Round trip: first pick sets departure, second sets return.
 * Keyboard (in the calendar): arrows move by day/week, PageUp/PageDown by month,
 * Home/End to week start/end, Enter or Space to choose, Escape to close.
 */
export function DateRangePicker({
  trip,
  depart,
  ret,
  onChange,
  errors,
}: {
  trip: 'round' | 'oneway';
  depart: string | null;
  ret: string | null;
  onChange: (v: { depart: string | null; ret: string | null }) => void;
  errors?: { depart?: string; ret?: string };
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<'depart' | 'ret'>('depart');
  // The calendar only renders after opening, so computing "today" on the client is safe.
  const [today] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : localToday(),
  );
  const uid = useId();
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState<{ year: number; month: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const departRef = useRef<HTMLButtonElement>(null);
  const retRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<'depart' | 'ret'>('depart');

  const max = today ? addDays(today, MAX_AHEAD_DAYS) : null;
  const disabled = (iso: string) =>
    !today ||
    iso < today ||
    (max !== null && iso > max) ||
    (picking === 'ret' && !!depart && iso < depart);

  function openFor(which: 'depart' | 'ret') {
    opener.current = which;
    const start = (which === 'ret' ? (ret ?? depart) : depart) ?? today ?? localToday();
    const d = fromIso(start);
    setPicking(which === 'ret' && !depart ? 'depart' : which);
    setFocusDate(start);
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    setOpen(true);
  }

  function choose(iso: string) {
    if (disabled(iso)) return;
    if (trip === 'oneway' || picking === 'depart') {
      const keepReturn = ret && ret >= iso ? ret : null;
      onChange({ depart: iso, ret: trip === 'round' ? keepReturn : null });
      if (trip === 'round') {
        setPicking('ret');
        return;
      }
      setOpen(false);
      return;
    }
    onChange({ depart, ret: iso });
    setOpen(false);
  }

  // Keep keyboard focus on the focused day.
  useEffect(() => {
    if (!open || !focusDate) return;
    const el = gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`);
    el?.focus();
  }, [open, focusDate, view]);

  function onGridKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!focusDate) return;
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let next: string | null = null;
    if (e.key in moves) next = addDays(focusDate, moves[e.key]!);
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      const d = fromIso(focusDate);
      const m = addMonths(d.getUTCFullYear(), d.getUTCMonth(), e.key === 'PageUp' ? -1 : 1);
      const day = Math.min(d.getUTCDate(), new Date(Date.UTC(m.year, m.month + 1, 0)).getUTCDate());
      next = `${m.year}-${String(m.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    } else if (e.key === 'Home') next = addDays(focusDate, -fromIso(focusDate).getUTCDay());
    else if (e.key === 'End') next = addDays(focusDate, 6 - fromIso(focusDate).getUTCDay());
    if (!next) return;
    e.preventDefault();
    setFocusDate(next);
    const d = fromIso(next);
    if (view) {
      const second = addMonths(view.year, view.month, 1);
      const inView =
        (d.getUTCFullYear() === view.year && d.getUTCMonth() === view.month) ||
        (d.getUTCFullYear() === second.year && d.getUTCMonth() === second.month);
      if (!inView) setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    }
  }

  const rangeEnd = picking === 'ret' && depart && !ret ? hover : ret;

  const renderMonth = (year: number, month: number, className?: string) => {
    return (
      <div className={className}>
        <p className="mb-2 text-center font-display font-bold" aria-live="polite">
          {monthLabel(year, month)}
        </p>
        <table role="grid" aria-label={monthLabel(year, month)} className="w-full border-collapse">
          <thead>
            <tr>
              {WEEKDAYS.map((w) => (
                <th
                  key={w}
                  scope="col"
                  className="pb-1 text-center text-xs font-semibold text-fg-subtle"
                >
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthWeeks(year, month).map((week, wi) => (
              <tr key={wi}>
                {week.map((iso, di) => {
                  if (!iso) return <td key={di} />;
                  const isStart = iso === depart;
                  const isEnd = iso === rangeEnd;
                  const inRange = !!depart && !!rangeEnd && iso > depart && iso < rangeEnd;
                  const off = disabled(iso);
                  return (
                    <td key={di} className={clsx('p-0 text-center', inRange && 'bg-primary-soft')}>
                      <button
                        type="button"
                        data-date={iso}
                        tabIndex={iso === focusDate ? 0 : -1}
                        aria-label={longDate(iso)}
                        aria-pressed={isStart || isEnd}
                        aria-disabled={off || undefined}
                        disabled={off}
                        onClick={() => choose(iso)}
                        onMouseEnter={() => setHover(iso)}
                        className={clsx(
                          'mx-auto grid size-11 place-items-center rounded-full text-[0.9375rem] tabular-nums transition-colors',
                          off &&
                            'cursor-not-allowed text-fg-subtle/50 line-through decoration-fg-subtle/40',
                          !off && !isStart && !isEnd && 'hover:bg-bg-muted',
                          (isStart || isEnd) && 'bg-primary font-bold text-primary-fg',
                          iso === today && !isStart && !isEnd && 'font-bold text-primary',
                        )}
                      >
                        {Number(iso.slice(8))}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const fieldButton = (
    which: 'depart' | 'ret',
    value: string | null,
    text: string,
    error?: string,
  ) => (
    <div className="min-w-0">
      <span id={`${uid}-${which}-label`} className="mb-1.5 block text-sm font-semibold text-fg">
        {text}
      </span>
      <button
        ref={which === 'depart' ? departRef : retRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open && picking === which}
        onClick={() => openFor(which)}
        aria-labelledby={`${uid}-${which}-label ${uid}-${which}-value`}
        aria-describedby={error ? `${uid}-${which}-error` : undefined}
        className={clsx(
          'flex min-h-12 w-full items-center gap-2.5 rounded-[var(--radius-control)] border bg-surface px-3.5 text-left text-base',
          error ? 'border-danger-600' : 'border-border-strong hover:border-ink-500',
          open && picking === which && 'border-primary ring-4 ring-primary/15',
        )}
      >
        <Icon name="calendar" size={20} className="shrink-0 text-fg-subtle" />
        <span
          id={`${uid}-${which}-value`}
          className={clsx('truncate', value ? 'font-medium text-fg' : 'text-fg-subtle')}
        >
          {value ? shortDate(value) : which === 'ret' && trip === 'oneway' ? 'One way' : 'Add date'}
        </span>
      </button>
      {error ? (
        <p
          id={`${uid}-${which}-error`}
          role="alert"
          className="mt-1.5 text-sm font-medium text-danger-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  );

  const second = view ? addMonths(view.year, view.month, 1) : null;
  const canGoBack =
    view && today
      ? `${view.year}-${String(view.month + 1).padStart(2, '0')}` > today.slice(0, 7)
      : false;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div className={clsx('grid gap-3', trip === 'round' ? 'grid-cols-2' : 'grid-cols-1')}>
          {fieldButton('depart', depart, 'Depart', errors?.depart)}
          {trip === 'round' ? fieldButton('ret', ret, 'Return', errors?.ret) : null}
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            (opener.current === 'ret' ? retRef : departRef).current?.focus();
          }}
          className="z-50 max-h-[var(--radix-popover-content-available-height)] w-[min(42rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-raised outline-none data-[state=open]:animate-menu-in"
          aria-label={picking === 'depart' ? 'Choose departure date' : 'Choose return date'}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous month"
              disabled={!canGoBack}
              onClick={() => view && setView(addMonths(view.year, view.month, -1))}
              className="grid size-11 place-items-center rounded-full hover:bg-bg-muted disabled:opacity-30"
            >
              <Icon name="chevron-left" size={20} />
            </button>
            <p className="text-sm font-semibold text-primary">
              {picking === 'depart' ? 'Select departure date' : 'Select return date'}
            </p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => view && setView(addMonths(view.year, view.month, 1))}
              className="grid size-11 place-items-center rounded-full hover:bg-bg-muted"
            >
              <Icon name="chevron-right" size={20} />
            </button>
          </div>
          {view && second ? (
            <div
              ref={gridRef}
              onKeyDown={onGridKey}
              className="grid gap-6 sm:grid-cols-2"
              onMouseLeave={() => setHover(null)}
            >
              {renderMonth(view.year, view.month)}
              {renderMonth(second.year, second.month, 'hidden sm:block')}
            </div>
          ) : null}
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm">
            <span className="text-fg-muted">
              {depart ? shortDate(depart) : 'Departure'}{' '}
              {trip === 'round' ? `– ${ret ? shortDate(ret) : 'Return'}` : ''}
            </span>
            <Popover.Close className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-link hover:bg-bg-muted">
              Done
            </Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
