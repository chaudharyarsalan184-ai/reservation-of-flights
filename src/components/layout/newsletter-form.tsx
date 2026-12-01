'use client';

import { useId, useState, type FormEvent } from 'react';
import { Icon } from '@/components/ui/icon';
import { clsx as cn } from 'clsx';

type Status =
  { kind: 'idle' } | { kind: 'sending' } | { kind: 'done' } | { kind: 'error'; message: string };

export function NewsletterForm() {
  const id = useId();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/newsletter/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), company: data.get('company') }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? 'Something went wrong. Please try again.');
      form.reset();
      setStatus({ kind: 'done' });
    } catch (err) {
      setStatus({ kind: 'error', message: (err as Error).message });
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate={false} aria-describedby={`${id}-status`}>
      <label htmlFor={`${id}-email`} className="font-display text-base font-bold text-white">
        Get fare alerts and travel tips
      </label>
      <p className="mt-1 text-sm text-navy-200">One or two emails a month. Unsubscribe any time.</p>
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden
      />
      <div className="mt-3 flex gap-2">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="min-h-12 w-full min-w-0 rounded-[var(--radius-control)] border border-white/25 bg-white/10 px-4 text-white placeholder:text-navy-200 focus:border-sky-300 focus:ring-4 focus:ring-sky-400/20 focus:outline-none"
        />
        <button
          type="submit"
          disabled={status.kind === 'sending'}
          className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] bg-white px-4 font-semibold text-navy-900 transition-colors hover:bg-sky-50 disabled:opacity-60"
        >
          {status.kind === 'sending' ? 'Sending…' : 'Subscribe'}
        </button>
      </div>
      <p
        id={`${id}-status`}
        role="status"
        aria-live="polite"
        className={cn(
          'mt-2 flex min-h-5 items-center gap-1.5 text-sm',
          status.kind === 'error' ? 'text-coral-200' : 'text-sky-200',
        )}
      >
        {status.kind === 'done' ? (
          <>
            <Icon name="check-circle" size={16} /> Thanks! Please check your inbox to confirm.
          </>
        ) : status.kind === 'error' ? (
          status.message
        ) : null}
      </p>
    </form>
  );
}
