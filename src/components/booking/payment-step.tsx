'use client';

import { Icon } from '@/components/ui/icon';
import { formatPrice } from '@/lib/format';

/**
 * Pluggable payment step.
 *
 * Today: "callback" — no payment online; an agent confirms the fare by phone and explains how to pay.
 * Later: add a provider (e.g. "stripe") that renders the provider's own hosted fields (Stripe
 * Elements / Payment Element). Card data then goes straight from the browser to the provider, which
 * returns a token; only that token (never card numbers) is sent to our server. Our server already
 * refuses any payment-like field in booking payloads (assertNoPaymentData in skyfares.server.ts).
 *
 * To add a provider: implement a component with this props contract, register it in PROVIDERS,
 * and select it with NEXT_PUBLIC_PAYMENT_PROVIDER (a public, non-secret value).
 */
export interface PaymentStepProps {
  total: number;
  currency: string;
  /** Called by providers that produce a token before submit (unused by "callback"). */
  onReady?: (state: { ready: boolean; token?: string }) => void;
}

function CallbackPayment({ total, currency }: PaymentStepProps) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-bg-subtle p-5">
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        <Icon name="lock" size={20} className="text-success-600" /> No payment needed now
      </p>
      <ul className="mt-3 flex flex-col gap-2 text-[0.9375rem]">
        <li className="flex gap-2">
          <Icon name="check" size={18} className="mt-0.5 shrink-0 text-success-600" />
          You won&apos;t be charged when you send this request.
        </li>
        <li className="flex gap-2">
          <Icon name="check" size={18} className="mt-0.5 shrink-0 text-success-600" />A travel agent
          calls you to confirm the fare (currently {formatPrice(total, currency)}) and seats.
        </li>
        <li className="flex gap-2">
          <Icon name="check" size={18} className="mt-0.5 shrink-0 text-success-600" />
          Your agent explains how to pay. We never ask for card details on this website or by email.
        </li>
      </ul>
    </div>
  );
}

const PROVIDERS = {
  callback: CallbackPayment,
} as const;

type ProviderName = keyof typeof PROVIDERS;

export function PaymentStep(props: PaymentStepProps) {
  const name = (process.env.NEXT_PUBLIC_PAYMENT_PROVIDER as ProviderName | undefined) ?? 'callback';
  const Provider = PROVIDERS[name] ?? CallbackPayment;
  return <Provider {...props} />;
}
