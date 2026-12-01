/**
 * Coordinates, IANA time zones and ICAO codes for airports used by routes and airport pages.
 * Used to COMPUTE distances (great-circle) and time differences instead of hand-typing them.
 * Coordinates are airport reference points to ~0.01°. TODO-VERIFY against each airport's AIP
 * entry before launch if exact figures are published.
 */
export interface AirportGeo {
  icao: string;
  lat: number;
  lon: number;
  tz: string;
}

export const AIRPORT_GEO: Readonly<Record<string, AirportGeo>> = {
  JFK: { icao: 'KJFK', lat: 40.6413, lon: -73.7781, tz: 'America/New_York' },
  EWR: { icao: 'KEWR', lat: 40.6895, lon: -74.1745, tz: 'America/New_York' },
  LGA: { icao: 'KLGA', lat: 40.7769, lon: -73.874, tz: 'America/New_York' },
  LAX: { icao: 'KLAX', lat: 33.9416, lon: -118.4085, tz: 'America/Los_Angeles' },
  ORD: { icao: 'KORD', lat: 41.9742, lon: -87.9073, tz: 'America/Chicago' },
  MDW: { icao: 'KMDW', lat: 41.7868, lon: -87.7522, tz: 'America/Chicago' },
  MIA: { icao: 'KMIA', lat: 25.7959, lon: -80.287, tz: 'America/New_York' },
  LAS: { icao: 'KLAS', lat: 36.084, lon: -115.1537, tz: 'America/Los_Angeles' },
  MCO: { icao: 'KMCO', lat: 28.4312, lon: -81.3081, tz: 'America/New_York' },
  ATL: { icao: 'KATL', lat: 33.6407, lon: -84.4277, tz: 'America/New_York' },
  SFO: { icao: 'KSFO', lat: 37.6213, lon: -122.379, tz: 'America/Los_Angeles' },
  CUN: { icao: 'MMUN', lat: 21.0365, lon: -86.8771, tz: 'America/Cancun' },
  MEX: { icao: 'MMMX', lat: 19.4361, lon: -99.0719, tz: 'America/Mexico_City' },
  SJU: { icao: 'TJSJ', lat: 18.4394, lon: -66.0018, tz: 'America/Puerto_Rico' },
  LHR: { icao: 'EGLL', lat: 51.47, lon: -0.4543, tz: 'Europe/London' },
  LGW: { icao: 'EGKK', lat: 51.1537, lon: -0.1821, tz: 'Europe/London' },
  STN: { icao: 'EGSS', lat: 51.886, lon: 0.2389, tz: 'Europe/London' },
  CDG: { icao: 'LFPG', lat: 49.0097, lon: 2.5479, tz: 'Europe/Paris' },
  ORY: { icao: 'LFPO', lat: 48.7262, lon: 2.3652, tz: 'Europe/Paris' },
  FCO: { icao: 'LIRF', lat: 41.8003, lon: 12.2389, tz: 'Europe/Rome' },
  BCN: { icao: 'LEBL', lat: 41.2974, lon: 2.0833, tz: 'Europe/Madrid' },
  MAD: { icao: 'LEMD', lat: 40.4983, lon: -3.5676, tz: 'Europe/Madrid' },
  HND: { icao: 'RJTT', lat: 35.5494, lon: 139.7798, tz: 'Asia/Tokyo' },
  NRT: { icao: 'RJAA', lat: 35.772, lon: 140.3929, tz: 'Asia/Tokyo' },
  DEL: { icao: 'VIDP', lat: 28.5562, lon: 77.1, tz: 'Asia/Kolkata' },
  BOM: { icao: 'VABB', lat: 19.0896, lon: 72.8656, tz: 'Asia/Kolkata' },
  DXB: { icao: 'OMDB', lat: 25.2532, lon: 55.3657, tz: 'Asia/Dubai' },
  SYD: { icao: 'YSSY', lat: -33.9399, lon: 151.1753, tz: 'Australia/Sydney' },
  GIG: { icao: 'SBGL', lat: -22.809, lon: -43.2506, tz: 'America/Sao_Paulo' },
};
