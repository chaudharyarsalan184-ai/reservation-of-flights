/**
 * City-centre coordinates (for Place/City structured data). Rounded to ~0.001°.
 * Deliberately separate from airport coordinates, which are not city locations.
 */
export const CITY_GEO: Readonly<Record<string, { lat: number; lon: number }>> = {
  'new-york': { lat: 40.7128, lon: -74.006 },
  'los-angeles': { lat: 34.0522, lon: -118.2437 },
  chicago: { lat: 41.8781, lon: -87.6298 },
  miami: { lat: 25.7617, lon: -80.1918 },
  'las-vegas': { lat: 36.1699, lon: -115.1398 },
  orlando: { lat: 28.5383, lon: -81.3792 },
  cancun: { lat: 21.1619, lon: -86.8515 },
  'mexico-city': { lat: 19.4326, lon: -99.1332 },
  'san-juan': { lat: 18.4655, lon: -66.1057 },
  london: { lat: 51.5074, lon: -0.1278 },
  paris: { lat: 48.8566, lon: 2.3522 },
  rome: { lat: 41.9028, lon: 12.4964 },
  barcelona: { lat: 41.3874, lon: 2.1686 },
  madrid: { lat: 40.4168, lon: -3.7038 },
  tokyo: { lat: 35.6762, lon: 139.6503 },
  delhi: { lat: 28.6139, lon: 77.209 },
  mumbai: { lat: 19.076, lon: 72.8777 },
  dubai: { lat: 25.2048, lon: 55.2708 },
  'rio-de-janeiro': { lat: -22.9068, lon: -43.1729 },
  sydney: { lat: -33.8688, lon: 151.2093 },
};
