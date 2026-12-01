import 'server-only';
import { airlineName } from '@content/airline-index';
import { airportCityName } from '@/lib/catalog';
import type { BookingRequestPayload } from '@/lib/api/skyfares.server';
import type { FlightOffer, Itinerary } from '@/lib/api/types';
import { formatDuration } from '@/lib/format';
import type { ContactInput, PassengerInput, PassengerType } from './passengers';
import type { BookingSession } from './session.server';

/**
 * Builds the CRM booking request in the shape the old site sent to
 * POST /api/consumer/bookings (flight, searchParams, passengers, contactDetails,
 * outboundFlight, returnFlight), WITHOUT the old `paymentData` block: card data never
 * leaves the customer's hands. Extra detail (segments, price breakdown) is nested inside
 * the existing objects so the agent sees the exact itinerary.
 */

const hhmm = (localIso: string) => localIso.slice(11, 16);

function leg(it: Itinerary, offer: FlightOffer) {
  const first = it.segments[0]!;
  const last = it.segments[it.segments.length - 1]!;
  return {
    airline: airlineName(first.carrier),
    airlineCode: first.carrier,
    flightNumber: first.flightNumber,
    departure: {
      time: hhmm(first.departLocal),
      date: first.departLocal.slice(0, 10),
      airport: airportCityName(first.from),
      city: airportCityName(first.from),
      code: first.from,
    },
    arrival: {
      time: hhmm(last.arriveLocal),
      date: last.arriveLocal.slice(0, 10),
      airport: airportCityName(last.to),
      city: airportCityName(last.to),
      code: last.to,
    },
    duration: formatDuration(it.durationMinutes),
    stops: it.stops,
    segments: it.segments.map((s) => ({
      flightNumber: s.flightNumber,
      operatingCarrier: s.operatingCarrier,
      from: s.from,
      to: s.to,
      departLocal: s.departLocal,
      arriveLocal: s.arriveLocal,
      cabin: s.cabin,
      bookingClass: s.bookingClass,
      aircraft: s.aircraft,
      baggage: s.baggage,
    })),
    validatingCarrier: offer.validatingCarrier,
  };
}

export function buildBookingPayload(
  session: BookingSession,
  passengers: (PassengerInput & { type: PassengerType })[],
  contact: { email: string; phone: string },
): BookingRequestPayload {
  const { offer, search } = session;
  const outbound = leg(offer.itineraries[0]!, offer);
  const ret = offer.itineraries[1] ? leg(offer.itineraries[1], offer) : null;
  const travelers = search.adults + search.children + search.infants;

  return {
    flight: {
      id: offer.id,
      airline: outbound.airline,
      airlineCode: outbound.airlineCode,
      flightNumber: outbound.flightNumber,
      departure: outbound.departure,
      arrival: outbound.arrival,
      duration: outbound.duration,
      stops: outbound.stops,
      price: offer.price.total,
      priceBreakdown: {
        currency: offer.price.currency,
        total: offer.price.total,
        base: offer.price.base,
        taxes: offer.price.taxes,
        perTraveler: offer.price.perTraveler,
      },
      returnFlight: ret,
      source: offer.source,
    },
    searchParams: {
      from: search.from,
      to: search.to,
      departureDate: search.depart,
      returnDate: search.return ?? '',
      passengers: String(travelers),
      adults: search.adults,
      children: search.children,
      infants: search.infants,
      cabin: search.cabin,
      tripType: search.trip === 'round' ? 'round-trip' : 'one-way',
      fromCity: airportCityName(search.from),
      toCity: airportCityName(search.to),
    },
    passengers: passengers.map((p) => ({
      title: p.title,
      firstName: p.firstName,
      middleName: p.middleName,
      lastName: p.lastName,
      email: contact.email,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender,
      type: p.type,
    })),
    contactDetails: { email: contact.email, phone: contact.phone },
    outboundFlight: outbound,
    returnFlight: ret,
  };
}

/** Normalised contact for the payload: US number in E.164. */
export function normaliseContact(c: ContactInput & { phone: string }) {
  return { email: c.email.trim().toLowerCase(), phone: `+1${c.phone}` };
}
