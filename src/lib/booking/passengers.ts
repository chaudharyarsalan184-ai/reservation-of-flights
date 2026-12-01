import { z } from 'zod';

/**
 * Passenger and contact rules, shared by the booking form (inline validation) and the
 * server (authoritative validation). Client-safe: no secrets.
 */

export type PassengerType = 'ADULT' | 'CHILD' | 'HELD_INFANT';

export const PASSENGER_LABELS: Record<PassengerType, string> = {
  ADULT: 'Adult',
  CHILD: 'Child',
  HELD_INFANT: 'Infant on lap',
};

/** Age bands at the departure date (common airline rules). */
const AGE_RULES: Record<PassengerType, { min: number; max: number; hint: string }> = {
  ADULT: { min: 12, max: 120, hint: '12 or older on the travel date' },
  CHILD: { min: 2, max: 11, hint: '2 to 11 years old on the travel date' },
  HELD_INFANT: { min: 0, max: 1, hint: 'Under 2 years old for the whole trip' },
};

export function ageRuleHint(type: PassengerType) {
  return AGE_RULES[type].hint;
}

/** Full years between a birth date and a date (both YYYY-MM-DD). */
export function ageOn(dob: string, on: string): number {
  const [by, bm, bd] = dob.split('-').map(Number) as [number, number, number];
  const [y, m, d] = on.split('-').map(Number) as [number, number, number];
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

export function passengerTypes(counts: {
  adults: number;
  children: number;
  infants: number;
}): PassengerType[] {
  return [
    ...Array<PassengerType>(counts.adults).fill('ADULT'),
    ...Array<PassengerType>(counts.children).fill('CHILD'),
    ...Array<PassengerType>(counts.infants).fill('HELD_INFANT'),
  ];
}

const NAME = /^[\p{L}][\p{L}' .-]*$/u;

export const passengerSchema = z.object({
  title: z.enum(['Mr', 'Ms', 'Mrs', 'Miss', 'Mx', 'Dr']),
  firstName: z
    .string()
    .trim()
    .min(1, 'Enter the first name')
    .max(50)
    .regex(NAME, 'Use letters only, as on the passport'),
  middleName: z
    .string()
    .trim()
    .max(50)
    .regex(NAME, 'Use letters only')
    .or(z.literal(''))
    .default(''),
  lastName: z
    .string()
    .trim()
    .min(1, 'Enter the last name')
    .max(50)
    .regex(NAME, 'Use letters only, as on the passport'),
  dateOfBirth: z.iso.date('Enter a valid date of birth'),
  // TODO-OWNER: confirm whether the ticketing system accepts "X" (unspecified) gender markers.
  gender: z.enum(['M', 'F'], 'Choose the gender shown on the passport'),
});

export type PassengerInput = z.infer<typeof passengerSchema>;

export const contactSchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com').max(254),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''))
    .refine((v) => v.length === 10, 'Enter a 10-digit US phone number with area code'),
});

export type ContactInput = z.input<typeof contactSchema>;

export function validatePassengerAge(
  p: PassengerInput,
  type: PassengerType,
  departDate: string,
  returnDate?: string,
) {
  const rule = AGE_RULES[type];
  const today = new Date().toISOString().slice(0, 10);
  if (p.dateOfBirth > today) return 'Date of birth cannot be in the future';
  const age = ageOn(p.dateOfBirth, departDate);
  if (age < rule.min || age > rule.max)
    return `${PASSENGER_LABELS[type]} must be ${rule.hint.toLowerCase()}`;
  if (type === 'HELD_INFANT' && returnDate && ageOn(p.dateOfBirth, returnDate) >= 2) {
    return 'An infant must be under 2 on the return date too; book a child seat instead';
  }
  return null;
}

export const bookingRequestSchema = z.object({
  passengers: z.array(passengerSchema).min(1).max(13),
  contact: contactSchema,
  consent: z.literal(true, 'Please confirm the details and accept the terms'),
});
