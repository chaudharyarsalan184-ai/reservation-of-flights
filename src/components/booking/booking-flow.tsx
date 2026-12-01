'use client';

import { clsx } from 'clsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import { Icon } from '@/components/ui/icon';
import type { FlightOffer } from '@/lib/api/types';
import {
  PASSENGER_LABELS,
  ageRuleHint,
  contactSchema,
  passengerSchema,
  passengerTypes,
  validatePassengerAge,
  type PassengerInput,
  type PassengerType,
} from '@/lib/booking/passengers';
import { localToday } from '@/lib/dates';
import type { FlightSearch } from '@/lib/search/params';
import { ItinerarySummary } from './itinerary-summary';
import { PaymentStep } from './payment-step';

type Step = 0 | 1 | 2;
const STEPS = ['Travelers', 'Contact', 'Review and request'] as const;

type PassengerDraft = Record<keyof PassengerInput, string>;
type PassengerErrors = Partial<Record<keyof PassengerInput, string>>;

const blankPassenger = (): PassengerDraft => ({
  title: '',
  firstName: '',
  middleName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
});

function maskPhone(raw: string) {
  const d = raw
    .replace(/\D/g, '')
    .replace(/^1(?=\d{10})/, '')
    .slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function passengerErrors(
  p: PassengerDraft,
  type: PassengerType,
  search: FlightSearch,
): PassengerErrors {
  const parsed = passengerSchema.safeParse(p);
  const errs: PassengerErrors = {};
  if (!parsed.success) {
    for (const i of parsed.error.issues) {
      const k = i.path[0] as keyof PassengerInput;
      errs[k] ??= k === 'title' ? 'Choose a title' : i.message;
    }
    return errs;
  }
  const age = validatePassengerAge(parsed.data, type, search.depart, search.return);
  if (age) errs.dateOfBirth = age;
  return errs;
}

export function BookingFlow({
  sessionId,
  offer,
  search,
}: {
  sessionId: string;
  offer: FlightOffer;
  search: FlightSearch;
}) {
  const router = useRouter();
  const types = passengerTypes(search);
  const storageKey = `rof:booking:${sessionId}`;
  const [step, setStep] = useState<Step>(0);
  const [passengers, setPassengers] = useState<PassengerDraft[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as {
          passengers?: PassengerDraft[];
        } | null;
        if (saved?.passengers?.length === types.length) return saved.passengers;
      } catch {
        /* ignore */
      }
    }
    return types.map(blankPassenger);
  });
  const [contact, setContact] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as {
          contact?: { email: string; phone: string };
        } | null;
        if (saved?.contact) return saved.contact;
      } catch {
        /* ignore */
      }
    }
    return { email: '', phone: '' };
  });
  const [pErrors, setPErrors] = useState<PassengerErrors[]>(() => types.map(() => ({})));
  const [cErrors, setCErrors] = useState<{ email?: string; phone?: string }>({});
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const today = typeof window === 'undefined' ? undefined : localToday();

  // Keep the draft through a refresh (session only; cleared when the tab closes).
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ passengers, contact }));
    } catch {
      /* ignore */
    }
  }, [storageKey, passengers, contact]);

  // Move focus to the step heading when the step changes (screen readers announce it).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    headingRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [step]);

  const updateP = (i: number, field: keyof PassengerInput, value: string) =>
    setPassengers((ps) => ps.map((p, j) => (j === i ? { ...p, [field]: value } : p)));

  const blurP = (i: number, field: keyof PassengerInput) => {
    const errs = passengerErrors(passengers[i]!, types[i]!, search);
    setPErrors((all) => all.map((e, j) => (j === i ? { ...e, [field]: errs[field] } : e)));
  };

  function focusFirstError() {
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );
  }

  function nextFromTravelers(e: FormEvent) {
    e.preventDefault();
    const all = passengers.map((p, i) => passengerErrors(p, types[i]!, search));
    setPErrors(all);
    if (all.some((x) => Object.keys(x).length)) return focusFirstError();
    setStep(1);
  }

  function contactErrors() {
    const parsed = contactSchema.safeParse(contact);
    const errs: { email?: string; phone?: string } = {};
    if (!parsed.success)
      for (const i of parsed.error.issues) errs[i.path[0] as 'email' | 'phone'] ??= i.message;
    return errs;
  }

  function nextFromContact(e: FormEvent) {
    e.preventDefault();
    const errs = contactErrors();
    setCErrors(errs);
    if (Object.keys(errs).length) return focusFirstError();
    setStep(2);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!consent) {
      setConsentError('Please confirm the details and accept the terms to continue');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/booking/${sessionId}/submit/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passengers, contact, consent: true }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        reference?: string;
        message?: string;
        issues?: { path: string; message: string }[];
      };
      if (!res.ok || !body.reference) {
        // Map server-side field errors back to the travelers step.
        const issues = body.issues ?? [];
        const pIssues = issues.filter((x) => x.path.startsWith('passengers.'));
        if (pIssues.length) {
          setPErrors((all) =>
            all.map((errs, i) => {
              const mine = pIssues.filter((x) => x.path.startsWith(`passengers.${i}.`));
              return mine.reduce(
                (acc, x) => ({ ...acc, [x.path.split('.')[2]!]: x.message }),
                errs,
              );
            }),
          );
          setStep(0);
        }
        throw new Error(body.message ?? 'We could not send your request. Please try again.');
      }
      sessionStorage.removeItem(storageKey);
      router.replace(`/booking/${sessionId}/confirmation/`);
    } catch (err) {
      setSubmitError((err as Error).message);
      setSubmitting(false);
    }
  }

  const travelersCount = types.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-12">
      <div className="min-w-0">
        {/* Progress */}
        <ol className="mb-6 flex gap-2" aria-label="Booking progress">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={i === step ? 'step' : undefined}
              className={clsx(
                'flex flex-1 flex-col gap-2 text-sm font-semibold',
                i <= step ? 'text-primary' : 'text-fg-subtle',
              )}
            >
              <span
                className={clsx(
                  'h-1.5 rounded-full',
                  i < step ? 'bg-primary' : i === step ? 'bg-primary/70' : 'bg-bg-muted',
                )}
              />
              <span>
                <span className="sr-only">Step {i + 1} of 3: </span>
                {label}
                {i < step ? <span className="sr-only"> (completed)</span> : null}
              </span>
            </li>
          ))}
        </ol>

        {/* Mobile itinerary (collapsible) */}
        <details className="mb-6 rounded-[var(--radius-card)] border border-border bg-surface lg:hidden">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-semibold [&::-webkit-details-marker]:hidden">
            Trip summary
            <Icon name="chevron-down" size={18} />
          </summary>
          <div className="border-t border-border p-5">
            <ItinerarySummary offer={offer} travelers={travelersCount} />
          </div>
        </details>

        {step === 0 ? (
          <form onSubmit={nextFromTravelers} noValidate>
            <h2 ref={headingRef} tabIndex={-1} className="text-h2 outline-none">
              Who&apos;s traveling?
            </h2>
            <p className="mt-2 text-fg-muted">
              Enter names exactly as they appear on each passport or government ID.
            </p>
            <div className="mt-6 flex flex-col gap-6">
              {passengers.map((p, i) => {
                const type = types[i]!;
                const errs = pErrors[i] ?? {};
                const section = `section-traveler${i + 1}`;
                const auto = (token: string) => (i === 0 ? `${section} ${token}` : 'off');
                return (
                  <fieldset
                    key={i}
                    className="rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:p-6"
                  >
                    <legend className="px-1 font-display text-lg font-bold">
                      Traveler {i + 1} · {PASSENGER_LABELS[type]}
                    </legend>
                    <div className="mt-2 grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]">
                      <Field label="Title" required error={errs.title}>
                        {(f) => (
                          <Select
                            {...f}
                            value={p.title}
                            onChange={(e) => updateP(i, 'title', e.target.value)}
                            onBlur={() => blurP(i, 'title')}
                            autoComplete={auto('honorific-prefix')}
                          >
                            <option value="">Select</option>
                            {(type === 'ADULT'
                              ? ['Mr', 'Ms', 'Mrs', 'Mx', 'Dr']
                              : ['Mr', 'Miss', 'Ms', 'Mx']
                            ).map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </Select>
                        )}
                      </Field>
                      <Field label="First name" required error={errs.firstName}>
                        {(f) => (
                          <Input
                            {...f}
                            value={p.firstName}
                            onChange={(e) => updateP(i, 'firstName', e.target.value)}
                            onBlur={() => blurP(i, 'firstName')}
                            autoComplete={auto('given-name')}
                            autoCapitalize="words"
                          />
                        )}
                      </Field>
                      <Field label="Last name" required error={errs.lastName}>
                        {(f) => (
                          <Input
                            {...f}
                            value={p.lastName}
                            onChange={(e) => updateP(i, 'lastName', e.target.value)}
                            onBlur={() => blurP(i, 'lastName')}
                            autoComplete={auto('family-name')}
                            autoCapitalize="words"
                          />
                        )}
                      </Field>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <Field label="Middle name" hint="If on passport" error={errs.middleName}>
                        {(f) => (
                          <Input
                            {...f}
                            value={p.middleName}
                            onChange={(e) => updateP(i, 'middleName', e.target.value)}
                            onBlur={() => blurP(i, 'middleName')}
                            autoComplete={auto('additional-name')}
                            autoCapitalize="words"
                          />
                        )}
                      </Field>
                      <Field
                        label="Date of birth"
                        required
                        hint={ageRuleHint(type)}
                        error={errs.dateOfBirth}
                      >
                        {(f) => (
                          <Input
                            {...f}
                            type="date"
                            max={today}
                            value={p.dateOfBirth}
                            onChange={(e) => updateP(i, 'dateOfBirth', e.target.value)}
                            onBlur={() => blurP(i, 'dateOfBirth')}
                            autoComplete={auto('bday')}
                          />
                        )}
                      </Field>
                      <Field label="Gender" required hint="As on the passport" error={errs.gender}>
                        {(f) => (
                          <Select
                            {...f}
                            value={p.gender}
                            onChange={(e) => updateP(i, 'gender', e.target.value)}
                            onBlur={() => blurP(i, 'gender')}
                            autoComplete={auto('sex')}
                          >
                            <option value="">Select</option>
                            <option value="F">Female</option>
                            <option value="M">Male</option>
                          </Select>
                        )}
                      </Field>
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/search/"
                onClick={(e) => {
                  e.preventDefault();
                  router.back();
                }}
                className="inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
              >
                <Icon name="chevron-left" size={18} /> Back to results
              </Link>
              <button type="submit" className={buttonClasses('primary', 'lg')}>
                Continue to contact details <Icon name="arrow-right" size={18} />
              </button>
            </div>
          </form>
        ) : null}

        {step === 1 ? (
          <form onSubmit={nextFromContact} noValidate>
            <h2 ref={headingRef} tabIndex={-1} className="text-h2 outline-none">
              How can we reach you?
            </h2>
            <p className="mt-2 text-fg-muted">
              A travel agent will call this number to confirm your fare and seats.
            </p>
            <div className="mt-6 grid gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6">
              <Field
                label="Email"
                required
                hint="We send your booking reference here."
                error={cErrors.email}
              >
                {(f) => (
                  <Input
                    {...f}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={contact.email}
                    onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                    onBlur={() => setCErrors((x) => ({ ...x, email: contactErrors().email }))}
                  />
                )}
              </Field>
              <Field
                label="Mobile phone"
                required
                hint="US number with area code."
                error={cErrors.phone}
              >
                {(f) => (
                  <Input
                    {...f}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="(555) 123-4567"
                    value={contact.phone}
                    onChange={(e) =>
                      setContact((c) => ({ ...c, phone: maskPhone(e.target.value) }))
                    }
                    onBlur={() => setCErrors((x) => ({ ...x, phone: contactErrors().phone }))}
                  />
                )}
              </Field>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
              >
                <Icon name="chevron-left" size={18} /> Travelers
              </button>
              <button type="submit" className={buttonClasses('primary', 'lg')}>
                Review your request <Icon name="arrow-right" size={18} />
              </button>
            </div>
          </form>
        ) : null}

        {step === 2 ? (
          <form onSubmit={submit} noValidate>
            <h2 ref={headingRef} tabIndex={-1} className="text-h2 outline-none">
              Review and send your request
            </h2>
            <div className="mt-6 flex flex-col gap-5">
              <section
                aria-labelledby="review-travelers"
                className="rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 id="review-travelers" className="font-display text-lg font-bold">
                    Travelers
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="min-h-11 font-semibold text-link hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <ul className="mt-2 flex flex-col gap-1 text-[0.9375rem]">
                  {passengers.map((p, i) => (
                    <li key={i}>
                      {p.title} {p.firstName} {p.middleName} {p.lastName} ·{' '}
                      {PASSENGER_LABELS[types[i]!]} · born {p.dateOfBirth}
                    </li>
                  ))}
                </ul>
              </section>
              <section
                aria-labelledby="review-contact"
                className="rounded-[var(--radius-card)] border border-border bg-surface p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 id="review-contact" className="font-display text-lg font-bold">
                    Contact
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-11 font-semibold text-link hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <p className="mt-2 text-[0.9375rem]">
                  {contact.email} · {contact.phone}
                </p>
              </section>
              <section aria-labelledby="review-payment">
                <h3 id="review-payment" className="sr-only">
                  Payment
                </h3>
                <PaymentStep total={offer.price.total} currency={offer.price.currency} />
              </section>
              <div>
                <Checkbox
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (e.target.checked) setConsentError(null);
                  }}
                  aria-invalid={consentError ? true : undefined}
                  aria-describedby={consentError ? 'consent-error' : undefined}
                  label={
                    <>
                      I confirm the traveler details match each passport, and I agree to the{' '}
                      <Link
                        href="/terms-and-conditions/"
                        className="font-semibold text-link underline"
                        target="_blank"
                      >
                        terms
                      </Link>{' '}
                      and{' '}
                      <Link
                        href="/privacy-policy/"
                        className="font-semibold text-link underline"
                        target="_blank"
                      >
                        privacy policy
                      </Link>
                      .
                    </>
                  }
                />
                {consentError ? (
                  <p
                    id="consent-error"
                    role="alert"
                    className="text-sm font-medium text-danger-600"
                  >
                    {consentError}
                  </p>
                ) : null}
              </div>
              {submitError ? (
                <p
                  role="alert"
                  className="rounded-2xl border border-danger-600/30 bg-danger-50 p-4 font-medium text-danger-700"
                >
                  {submitError}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-11 items-center gap-1 font-semibold text-link hover:underline"
                >
                  <Icon name="chevron-left" size={18} /> Contact
                </button>
                <button type="submit" disabled={submitting} className={buttonClasses('cta', 'lg')}>
                  {submitting ? 'Sending…' : 'Send booking request'}
                </button>
              </div>
            </div>
          </form>
        ) : null}
      </div>

      {/* Desktop itinerary (sticky) */}
      <aside aria-label="Trip summary" className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-h)+1.5rem)] rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-card">
          <p className="mb-4 font-display text-lg font-bold">Your trip</p>
          <ItinerarySummary offer={offer} travelers={travelersCount} />
        </div>
      </aside>
    </div>
  );
}
