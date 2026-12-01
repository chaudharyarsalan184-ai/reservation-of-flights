'use client';

import { useState, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';

export const CONTACT_TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'booking-request', label: 'A booking request I sent' },
  { value: 'manage-booking', label: 'Change or cancel a booking' },
  { value: 'premium-quote', label: 'Business, premium or first class quote' },
  { value: 'other', label: 'Something else' },
] as const;

type Errors = Partial<Record<'name' | 'email' | 'phone' | 'message', string>>;
type Status =
  { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(data: FormData): Errors {
  const e: Errors = {};
  const name = String(data.get('name') ?? '').trim();
  const email = String(data.get('email') ?? '').trim();
  const phone = String(data.get('phone') ?? '').replace(/\D/g, '');
  const message = String(data.get('message') ?? '').trim();
  if (name.length < 2) e.name = 'Enter your name';
  if (!EMAIL.test(email)) e.email = 'Enter a valid email address, like name@example.com';
  if (phone && (phone.length < 10 || phone.length > 15))
    e.phone = 'Enter a phone number with area code';
  if (message.length < 10) e.message = 'Tell us a little more (at least 10 characters)';
  return e;
}

/** US phone mask: (555) 123-4567 as the user types. */
function maskPhone(raw: string) {
  const d = raw
    .replace(/\D/g, '')
    .replace(/^1(?=\d{10})/, '')
    .slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export function ContactForm({ defaultTopic = 'general' }: { defaultTopic?: string }) {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [phone, setPhone] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);
    if (Object.keys(found).length) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message ?? 'Something went wrong. Please try again.');
      form.reset();
      setPhone('');
      setStatus({ kind: 'sent' });
    } catch (err) {
      setStatus({ kind: 'error', message: (err as Error).message });
    }
  }

  if (status.kind === 'sent') {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-card)] border border-success-600/30 bg-success-50 p-6 text-success-700"
      >
        <p className="flex items-center gap-2 font-display text-lg font-bold">
          <Icon name="check-circle" size={22} /> Message sent
        </p>
        <p className="mt-2">Thanks for getting in touch. Our team will reply by email or phone.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5" aria-label="Contact form">
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" required error={errors.name}>
          {(p) => <Input {...p} name="name" autoComplete="name" />}
        </Field>
        <Field label="Email" required error={errors.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" />}
        </Field>
        <Field label="Phone" hint="Optional. US number with area code." error={errors.phone}>
          {(p) => (
            <Input
              {...p}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(555) 123-4567"
              value={phone}
              onChange={(e) => setPhone(maskPhone(e.target.value))}
            />
          )}
        </Field>
        <Field label="Booking reference" hint="If you have one">
          {(p) => <Input {...p} name="reference" autoComplete="off" className="uppercase" />}
        </Field>
      </div>
      <Field label="What is it about?">
        {(p) => (
          <Select {...p} name="topic" defaultValue={defaultTopic}>
            {CONTACT_TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Message" required error={errors.message}>
        {(p) => <Textarea {...p} name="message" rows={5} />}
      </Field>
      <p className="text-sm text-fg-muted">
        Please don&apos;t include card or passport numbers. We never ask for payment details by
        email or on this website.
      </p>
      {status.kind === 'error' ? (
        <p role="alert" className="flex items-center gap-2 font-medium text-danger-600">
          <Icon name="alert" size={18} /> {status.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={status.kind === 'sending'}
        className={buttonClasses('cta', 'lg', 'w-full sm:w-auto')}
      >
        {status.kind === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
