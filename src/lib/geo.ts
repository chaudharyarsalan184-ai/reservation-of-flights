import { AIRPORT_GEO } from '../../content/airport-geo.ts';

/** Computed geography: distances and time differences come from data, never hand-typed. */

const EARTH_RADIUS_KM = 6371.0088;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Spherical great-circle distance (fallback if Vincenty does not converge). */
export function greatCircleKm(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Geodesic distance on the WGS-84 ellipsoid (Vincenty inverse formula), the basis of
 * published airport-to-airport distances. Accurate to well under a mile.
 */
export function geodesicKm(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const A = 6378137;
  const F = 1 / 298.257223563;
  const B = A * (1 - F);
  const L = toRad(b.lon - a.lon);
  const U1 = Math.atan((1 - F) * Math.tan(toRad(a.lat)));
  const U2 = Math.atan((1 - F) * Math.tan(toRad(b.lat)));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);
  let lambda = L;
  for (let i = 0; i < 200; i++) {
    const sinL = Math.sin(lambda);
    const cosL = Math.cos(lambda);
    const sinSigma = Math.sqrt((cosU2 * sinL) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosL) ** 2);
    if (sinSigma === 0) return 0;
    const cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosL;
    const sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinL) / sinSigma;
    const cos2Alpha = 1 - sinAlpha ** 2;
    const cos2SigmaM = cos2Alpha === 0 ? 0 : cosSigma - (2 * sinU1 * sinU2) / cos2Alpha;
    const C = (F / 16) * cos2Alpha * (4 + F * (4 - 3 * cos2Alpha));
    const prev = lambda;
    lambda =
      L +
      (1 - C) *
        F *
        sinAlpha *
        (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM ** 2)));
    if (Math.abs(lambda - prev) < 1e-12) {
      const u2 = (cos2Alpha * (A * A - B * B)) / (B * B);
      const bigA = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)));
      const bigB = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
      const deltaSigma =
        bigB *
        sinSigma *
        (cos2SigmaM +
          (bigB / 4) *
            (cosSigma * (-1 + 2 * cos2SigmaM ** 2) -
              (bigB / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)));
      return (B * bigA * (sigma - deltaSigma)) / 1000;
    }
  }
  return greatCircleKm(a, b);
}

export function airportDistance(
  fromIata: string,
  toIata: string,
): { km: number; miles: number } | null {
  const a = AIRPORT_GEO[fromIata];
  const b = AIRPORT_GEO[toIata];
  if (!a || !b) return null;
  const km = geodesicKm(a, b);
  return { km: Math.round(km), miles: Math.round(km / 1.609344) };
}

/** UTC offset in minutes for a time zone at a given instant, e.g. America/New_York in Jan -> -300. */
export function utcOffsetMinutes(tz: string, at: Date): number {
  const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value;
  const m = part?.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 0; // "GMT" alone means UTC+0
  const sign = m[1] === '-' ? -1 : 1;
  return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

export interface TimeDifference {
  /** Destination minus origin, in hours, in mid-January and mid-July (DST can change it). */
  january: number;
  july: number;
}

export function timeDifference(
  fromIata: string,
  toIata: string,
  year = 2027,
): TimeDifference | null {
  const a = AIRPORT_GEO[fromIata];
  const b = AIRPORT_GEO[toIata];
  if (!a || !b) return null;
  const diff = (d: Date) => (utcOffsetMinutes(b.tz, d) - utcOffsetMinutes(a.tz, d)) / 60;
  return {
    january: diff(new Date(Date.UTC(year, 0, 15, 12))),
    july: diff(new Date(Date.UTC(year, 6, 15, 12))),
  };
}

const fmtHours = (h: number) => {
  if (h === 0) return 'same time';
  const abs = Math.abs(h);
  const whole = Math.floor(abs);
  const mins = Math.round((abs - whole) * 60);
  const text = mins ? `${whole}h ${mins}m` : `${whole} hour${whole === 1 ? '' : 's'}`;
  return `${text} ${h > 0 ? 'ahead' : 'behind'}`;
};

/** "5 hours ahead" or "4–5 hours ahead (varies with daylight saving)". */
export function describeTimeDifference(d: TimeDifference): string {
  if (d.january === d.july) return fmtHours(d.january);
  return `${fmtHours(d.january)} in January, ${fmtHours(d.july)} in July (daylight saving)`;
}
