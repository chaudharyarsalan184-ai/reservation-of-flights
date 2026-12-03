/**
 * Site catalog: the single list of entities (and their slugs) that the site publishes.
 * Navigation, footer, sitemaps and page templates all read from here, so a slug is
 * defined exactly once. Rich page content (Phase 3) is keyed by these slugs.
 *
 * To add a route/city/airport: add an entry here, then add its content file (see README).
 */

export type ContinentSlug = 'north-america' | 'south-america' | 'europe' | 'asia' | 'oceania';

export interface Continent {
  slug: ContinentSlug;
  name: string;
}

export interface Country {
  slug: string;
  name: string;
  continent: ContinentSlug;
  /** Puerto Rico is a US territory, not a sovereign country. */
  kind: 'country' | 'territory';
}

export interface City {
  slug: string;
  name: string;
  country: string;
  /** IATA codes of the city's airports, main airport first. */
  airports: string[];
  /** Shown with an image in the Destinations mega-menu. */
  featured?: boolean;
}

export type AirportRegion = 'north-america' | 'latin-america' | 'europe' | 'asia' | 'middle-east';

export interface Airport {
  iata: string;
  /** URL slug: [airport-name]-[iata] */
  slug: string;
  /** Official name. TODO-VERIFY against each airport's official website before launch. */
  name: string;
  city: string;
  region: AirportRegion;
}

export interface Route {
  /** [origin-city]-to-[dest-city] */
  slug: string;
  from: string;
  to: string;
  /** Airports used for price sampling and the prefilled search widget. */
  fromIata: string;
  toIata: string;
  /** One of the top routes that gets daily sampled prices. */
  priceTracked: boolean;
}

export interface Airline {
  slug: string;
  name: string;
  iata: string;
}

export interface DealCategory {
  slug: string;
  name: string;
  short: string;
  icon: 'zap' | 'briefcase' | 'graduation' | 'users' | 'globe' | 'sun';
}

export const CONTINENTS: readonly Continent[] = [
  { slug: 'north-america', name: 'North America' },
  { slug: 'europe', name: 'Europe' },
  { slug: 'asia', name: 'Asia' },
  { slug: 'south-america', name: 'South America' },
  { slug: 'oceania', name: 'Oceania' },
];

export const COUNTRIES: readonly Country[] = [
  { slug: 'united-states', name: 'United States', continent: 'north-america', kind: 'country' },
  { slug: 'mexico', name: 'Mexico', continent: 'north-america', kind: 'country' },
  { slug: 'puerto-rico', name: 'Puerto Rico', continent: 'north-america', kind: 'territory' },
  { slug: 'united-kingdom', name: 'United Kingdom', continent: 'europe', kind: 'country' },
  { slug: 'france', name: 'France', continent: 'europe', kind: 'country' },
  { slug: 'italy', name: 'Italy', continent: 'europe', kind: 'country' },
  { slug: 'spain', name: 'Spain', continent: 'europe', kind: 'country' },
  { slug: 'japan', name: 'Japan', continent: 'asia', kind: 'country' },
  { slug: 'india', name: 'India', continent: 'asia', kind: 'country' },
  {
    slug: 'united-arab-emirates',
    name: 'United Arab Emirates',
    continent: 'asia',
    kind: 'country',
  },
  { slug: 'brazil', name: 'Brazil', continent: 'south-america', kind: 'country' },
  { slug: 'australia', name: 'Australia', continent: 'oceania', kind: 'country' },
  { slug: 'ireland', name: 'Ireland', continent: 'europe', kind: 'country' },
  { slug: 'netherlands', name: 'Netherlands', continent: 'europe', kind: 'country' },
  { slug: 'germany', name: 'Germany', continent: 'europe', kind: 'country' },
  { slug: 'portugal', name: 'Portugal', continent: 'europe', kind: 'country' },
  { slug: 'greece', name: 'Greece', continent: 'europe', kind: 'country' },
  { slug: 'israel', name: 'Israel', continent: 'asia', kind: 'country' },
  { slug: 'south-korea', name: 'South Korea', continent: 'asia', kind: 'country' },
  { slug: 'colombia', name: 'Colombia', continent: 'south-america', kind: 'country' },
  { slug: 'jamaica', name: 'Jamaica', continent: 'north-america', kind: 'country' },
  { slug: 'dominican-republic', name: 'Dominican Republic', continent: 'north-america', kind: 'country' },
];

export const CITIES: readonly City[] = [
  {
    slug: 'new-york',
    name: 'New York',
    country: 'united-states',
    airports: ['JFK', 'EWR', 'LGA'],
    featured: true,
  },
  { slug: 'los-angeles', name: 'Los Angeles', country: 'united-states', airports: ['LAX'] },
  { slug: 'chicago', name: 'Chicago', country: 'united-states', airports: ['ORD', 'MDW'] },
  { slug: 'miami', name: 'Miami', country: 'united-states', airports: ['MIA'] },
  { slug: 'las-vegas', name: 'Las Vegas', country: 'united-states', airports: ['LAS'] },
  { slug: 'orlando', name: 'Orlando', country: 'united-states', airports: ['MCO'] },
  { slug: 'boston', name: 'Boston', country: 'united-states', airports: ['BOS'] },
  { slug: 'san-francisco', name: 'San Francisco', country: 'united-states', airports: ['SFO'] },
  { slug: 'washington-dc', name: 'Washington, DC', country: 'united-states', airports: ['IAD', 'DCA'] },
  { slug: 'dallas', name: 'Dallas', country: 'united-states', airports: ['DFW'] },
  { slug: 'houston', name: 'Houston', country: 'united-states', airports: ['IAH'] },
  { slug: 'atlanta', name: 'Atlanta', country: 'united-states', airports: ['ATL'] },
  { slug: 'seattle', name: 'Seattle', country: 'united-states', airports: ['SEA'] },
  {
    slug: 'cancun',
    name: 'Cancún',
    country: 'mexico',
    airports: ['CUN'],
    featured: true,
  },
  { slug: 'mexico-city', name: 'Mexico City', country: 'mexico', airports: ['MEX'] },
  { slug: 'san-juan', name: 'San Juan', country: 'puerto-rico', airports: ['SJU'] },
  { slug: 'montego-bay', name: 'Montego Bay', country: 'jamaica', airports: ['MBJ'] },
  { slug: 'punta-cana', name: 'Punta Cana', country: 'dominican-republic', airports: ['PUJ'] },
  {
    slug: 'london',
    name: 'London',
    country: 'united-kingdom',
    airports: ['LHR', 'LGW', 'STN'],
    featured: true,
  },
  {
    slug: 'paris',
    name: 'Paris',
    country: 'france',
    airports: ['CDG', 'ORY'],
    featured: true,
  },
  {
    slug: 'rome',
    name: 'Rome',
    country: 'italy',
    airports: ['FCO'],
    featured: true,
  },
  { slug: 'barcelona', name: 'Barcelona', country: 'spain', airports: ['BCN'] },
  { slug: 'madrid', name: 'Madrid', country: 'spain', airports: ['MAD'] },
  { slug: 'milan', name: 'Milan', country: 'italy', airports: ['MXP', 'LIN'] },
  { slug: 'dublin', name: 'Dublin', country: 'ireland', airports: ['DUB'] },
  { slug: 'amsterdam', name: 'Amsterdam', country: 'netherlands', airports: ['AMS'] },
  { slug: 'frankfurt', name: 'Frankfurt', country: 'germany', airports: ['FRA'] },
  { slug: 'lisbon', name: 'Lisbon', country: 'portugal', airports: ['LIS'] },
  { slug: 'athens', name: 'Athens', country: 'greece', airports: ['ATH'] },
  {
    slug: 'tokyo',
    name: 'Tokyo',
    country: 'japan',
    airports: ['HND', 'NRT'],
    featured: true,
  },
  { slug: 'delhi', name: 'Delhi', country: 'india', airports: ['DEL'] },
  { slug: 'mumbai', name: 'Mumbai', country: 'india', airports: ['BOM'] },
  { slug: 'tel-aviv', name: 'Tel Aviv', country: 'israel', airports: ['TLV'] },
  { slug: 'seoul', name: 'Seoul', country: 'south-korea', airports: ['ICN'] },
  {
    slug: 'dubai',
    name: 'Dubai',
    country: 'united-arab-emirates',
    airports: ['DXB'],
    featured: true,
  },
  { slug: 'rio-de-janeiro', name: 'Rio de Janeiro', country: 'brazil', airports: ['GIG'] },
  { slug: 'sao-paulo', name: 'São Paulo', country: 'brazil', airports: ['GRU'] },
  { slug: 'bogota', name: 'Bogotá', country: 'colombia', airports: ['BOG'] },
  {
    slug: 'sydney',
    name: 'Sydney',
    country: 'australia',
    airports: ['SYD'],
    featured: true,
  },
];

export const AIRPORTS: readonly Airport[] = [
  {
    iata: 'JFK',
    slug: 'john-f-kennedy-international-airport-jfk',
    name: 'John F. Kennedy International Airport',
    city: 'new-york',
    region: 'north-america',
  },
  {
    iata: 'LAX',
    slug: 'los-angeles-international-airport-lax',
    name: 'Los Angeles International Airport',
    city: 'los-angeles',
    region: 'north-america',
  },
  {
    iata: 'ORD',
    slug: 'chicago-ohare-international-airport-ord',
    name: "Chicago O'Hare International Airport",
    city: 'chicago',
    region: 'north-america',
  },
  {
    iata: 'ATL',
    slug: 'hartsfield-jackson-atlanta-international-airport-atl',
    name: 'Hartsfield-Jackson Atlanta International Airport',
    city: 'atlanta',
    region: 'north-america',
  },
  {
    iata: 'MIA',
    slug: 'miami-international-airport-mia',
    name: 'Miami International Airport',
    city: 'miami',
    region: 'north-america',
  },
  {
    iata: 'SFO',
    slug: 'san-francisco-international-airport-sfo',
    name: 'San Francisco International Airport',
    city: 'san-francisco',
    region: 'north-america',
  },
  {
    iata: 'CUN',
    slug: 'cancun-international-airport-cun',
    name: 'Cancún International Airport',
    city: 'cancun',
    region: 'latin-america',
  },
  {
    iata: 'LHR',
    slug: 'london-heathrow-airport-lhr',
    name: 'London Heathrow Airport',
    city: 'london',
    region: 'europe',
  },
  {
    iata: 'CDG',
    slug: 'paris-charles-de-gaulle-airport-cdg',
    name: 'Paris Charles de Gaulle Airport',
    city: 'paris',
    region: 'europe',
  },
  {
    iata: 'FCO',
    slug: 'rome-fiumicino-airport-fco',
    name: 'Rome Fiumicino Airport',
    city: 'rome',
    region: 'europe',
  },
  {
    iata: 'MAD',
    slug: 'madrid-barajas-airport-mad',
    name: 'Adolfo Suárez Madrid-Barajas Airport',
    city: 'madrid',
    region: 'europe',
  },
  {
    iata: 'DXB',
    slug: 'dubai-international-airport-dxb',
    name: 'Dubai International Airport',
    city: 'dubai',
    region: 'middle-east',
  },
  {
    iata: 'DEL',
    slug: 'indira-gandhi-international-airport-del',
    name: 'Indira Gandhi International Airport',
    city: 'delhi',
    region: 'asia',
  },
  {
    iata: 'BOM',
    slug: 'chhatrapati-shivaji-maharaj-international-airport-bom',
    name: 'Chhatrapati Shivaji Maharaj International Airport',
    city: 'mumbai',
    region: 'asia',
  },
  {
    iata: 'HND',
    slug: 'tokyo-haneda-airport-hnd',
    name: 'Tokyo Haneda Airport',
    city: 'tokyo',
    region: 'asia',
  },
];

const route = (
  from: string,
  to: string,
  fromIata: string,
  toIata: string,
  priceTracked = true,
): Route => ({
  slug: `${from}-to-${to}`,
  from,
  to,
  fromIata,
  toIata,
  priceTracked,
});

/**
 * Published route pages. Every route is price-tracked (owner decision 2026-12-03: daily sample of
 * 3 date pairs for all routes). Order matters: the first routes appear in menus and the footer.
 */
export const ROUTES: readonly Route[] = [
  route('new-york', 'london', 'JFK', 'LHR'),
  route('new-york', 'paris', 'JFK', 'CDG'),
  route('new-york', 'rome', 'JFK', 'FCO'),
  route('new-york', 'delhi', 'JFK', 'DEL'),
  route('new-york', 'dubai', 'JFK', 'DXB'),
  route('new-york', 'cancun', 'JFK', 'CUN'),
  route('new-york', 'san-juan', 'JFK', 'SJU'),
  route('new-york', 'los-angeles', 'JFK', 'LAX'),
  route('new-york', 'miami', 'JFK', 'MIA'),
  route('new-york', 'las-vegas', 'JFK', 'LAS'),
  route('los-angeles', 'new-york', 'LAX', 'JFK'),
  route('los-angeles', 'tokyo', 'LAX', 'HND'),
  route('los-angeles', 'london', 'LAX', 'LHR'),
  route('los-angeles', 'sydney', 'LAX', 'SYD'),
  route('los-angeles', 'mexico-city', 'LAX', 'MEX'),
  route('chicago', 'london', 'ORD', 'LHR'),
  route('chicago', 'delhi', 'ORD', 'DEL'),
  route('chicago', 'cancun', 'ORD', 'CUN'),
  route('miami', 'madrid', 'MIA', 'MAD'),
  route('miami', 'rio-de-janeiro', 'MIA', 'GIG'),
  // Transatlantic
  route('new-york', 'dublin', 'JFK', 'DUB'),
  route('new-york', 'madrid', 'JFK', 'MAD'),
  route('new-york', 'amsterdam', 'JFK', 'AMS'),
  route('new-york', 'frankfurt', 'JFK', 'FRA'),
  route('new-york', 'lisbon', 'JFK', 'LIS'),
  route('new-york', 'milan', 'JFK', 'MXP'),
  route('new-york', 'barcelona', 'JFK', 'BCN'),
  route('new-york', 'athens', 'JFK', 'ATH'),
  route('new-york', 'tel-aviv', 'JFK', 'TLV'),
  route('boston', 'london', 'BOS', 'LHR'),
  route('boston', 'dublin', 'BOS', 'DUB'),
  route('boston', 'paris', 'BOS', 'CDG'),
  route('boston', 'rome', 'BOS', 'FCO'),
  route('chicago', 'dublin', 'ORD', 'DUB'),
  route('chicago', 'paris', 'ORD', 'CDG'),
  route('chicago', 'frankfurt', 'ORD', 'FRA'),
  route('miami', 'london', 'MIA', 'LHR'),
  route('miami', 'paris', 'MIA', 'CDG'),
  route('los-angeles', 'paris', 'LAX', 'CDG'),
  route('san-francisco', 'london', 'SFO', 'LHR'),
  route('san-francisco', 'paris', 'SFO', 'CDG'),
  route('washington-dc', 'london', 'IAD', 'LHR'),
  route('washington-dc', 'paris', 'IAD', 'CDG'),
  route('dallas', 'london', 'DFW', 'LHR'),
  route('houston', 'london', 'IAH', 'LHR'),
  route('atlanta', 'london', 'ATL', 'LHR'),
  route('atlanta', 'paris', 'ATL', 'CDG'),
  route('seattle', 'london', 'SEA', 'LHR'),
  route('orlando', 'london', 'MCO', 'LHR'),
  // Asia, Middle East and the Pacific
  route('new-york', 'tokyo', 'JFK', 'HND'),
  route('new-york', 'mumbai', 'JFK', 'BOM'),
  route('new-york', 'seoul', 'JFK', 'ICN'),
  route('chicago', 'tokyo', 'ORD', 'HND'),
  route('los-angeles', 'seoul', 'LAX', 'ICN'),
  route('san-francisco', 'tokyo', 'SFO', 'HND'),
  route('san-francisco', 'delhi', 'SFO', 'DEL'),
  route('washington-dc', 'dubai', 'IAD', 'DXB'),
  route('seattle', 'tokyo', 'SEA', 'HND'),
  // Mexico, the Caribbean and Latin America
  route('new-york', 'sao-paulo', 'JFK', 'GRU'),
  route('new-york', 'mexico-city', 'JFK', 'MEX'),
  route('new-york', 'montego-bay', 'JFK', 'MBJ'),
  route('new-york', 'punta-cana', 'JFK', 'PUJ'),
  route('chicago', 'mexico-city', 'ORD', 'MEX'),
  route('miami', 'cancun', 'MIA', 'CUN'),
  route('miami', 'sao-paulo', 'MIA', 'GRU'),
  route('miami', 'bogota', 'MIA', 'BOG'),
  route('miami', 'mexico-city', 'MIA', 'MEX'),
  route('los-angeles', 'cancun', 'LAX', 'CUN'),
  route('dallas', 'cancun', 'DFW', 'CUN'),
  route('houston', 'mexico-city', 'IAH', 'MEX'),
  route('atlanta', 'cancun', 'ATL', 'CUN'),
  route('orlando', 'san-juan', 'MCO', 'SJU'),
  // Within the US
  route('los-angeles', 'san-francisco', 'LAX', 'SFO'),
  route('los-angeles', 'las-vegas', 'LAX', 'LAS'),
  route('chicago', 'new-york', 'ORD', 'LGA'),
  route('new-york', 'chicago', 'LGA', 'ORD'),
  route('new-york', 'orlando', 'JFK', 'MCO'),
];

export const AIRLINES: readonly Airline[] = [
  { slug: 'american-airlines', name: 'American Airlines', iata: 'AA' },
  { slug: 'delta-air-lines', name: 'Delta Air Lines', iata: 'DL' },
  { slug: 'united-airlines', name: 'United Airlines', iata: 'UA' },
  { slug: 'jetblue', name: 'JetBlue', iata: 'B6' },
  { slug: 'british-airways', name: 'British Airways', iata: 'BA' },
  { slug: 'air-france', name: 'Air France', iata: 'AF' },
  { slug: 'lufthansa', name: 'Lufthansa', iata: 'LH' },
  { slug: 'emirates', name: 'Emirates', iata: 'EK' },
  { slug: 'qatar-airways', name: 'Qatar Airways', iata: 'QR' },
  { slug: 'air-india', name: 'Air India', iata: 'AI' },
];

export const DEAL_CATEGORIES: readonly DealCategory[] = [
  {
    slug: 'last-minute-flights',
    name: 'Last-minute flights',
    short: 'Departures in the next few weeks',
    icon: 'zap',
  },
  {
    slug: 'international-flights',
    name: 'International flights',
    short: 'Fares to Europe, Asia and beyond',
    icon: 'globe',
  },
  {
    slug: 'business-class',
    name: 'Business class',
    short: 'Premium cabins, quoted by our agents',
    icon: 'briefcase',
  },
  {
    slug: 'student-flights',
    name: 'Student flights',
    short: 'Budget fares for study and gap years',
    icon: 'graduation',
  },
  {
    slug: 'family-vacations',
    name: 'Family vacations',
    short: 'Beach and theme-park trips for families',
    icon: 'users',
  },
  {
    slug: 'domestic-flights',
    name: 'Domestic flights',
    short: 'Fares within the US and to Puerto Rico',
    icon: 'sun',
  },
];
