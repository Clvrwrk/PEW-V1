/**
 * src/data/officeDirectory.ts
 *
 * Single source of truth for Pro Exteriors office facts (NAP + hours + pin
 * coordinates) and for the state-coverage count.
 *
 * The office content collection (src/content/offices/*.mdx) holds the same NAP
 * for each office page. `npm run audit:offices` (post-build) fails if the two
 * disagree, so HTML, JSON-LD, map cards, /locations/ cards, footer and llms.txt
 * cannot drift apart.
 */

export const OFFICE_HOURS = 'Mon-Fri: 7am - 6pm';
export const OFFICE_EMAIL = 'Office@proexteriorsus.com';

export const MAIN_PHONE = '844-336-PROS';
export const MAIN_PHONE_TEL = 'tel:+18443367767';

export type DirectoryOffice = {
  /** Slug of the matching src/content/offices/<slug>.mdx entry and /locations/<slug>/ URL. */
  slug: string;
  /** Map pin id. */
  mapId: string;
  /** Label on the /locations/ card and map pin card. */
  cardName: string;
  /** Label in the footer Locations column. */
  footerLabel: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  phoneTel: string;
  hours: string;
  lat: number;
  lng: number;
  licenseDisplay?: string;
};

export function officeAddress(o: DirectoryOffice): string {
  return `${o.street}, ${o.city}, ${o.state} ${o.zip}`;
}

export function officeUrl(o: DirectoryOffice): string {
  return `/locations/${o.slug}/`;
}

export const OFFICE_DIRECTORY: DirectoryOffice[] = [
  {
    slug: 'dallas-hq',
    mapId: 'richardson-tx',
    cardName: 'Richardson, TX',
    footerLabel: 'Dallas HQ',
    street: '1778 N Plano Rd #118',
    city: 'Richardson',
    state: 'TX',
    zip: '75081',
    phone: '(469) 535-1708',
    phoneTel: 'tel:+14695351708',
    hours: OFFICE_HOURS,
    lat: 32.9483,
    lng: -96.7299,
  },
  {
    slug: 'wichita',
    mapId: 'wichita-ks',
    cardName: 'Wichita, KS',
    footerLabel: 'Wichita, KS',
    street: '801 E Douglas Ave #270',
    city: 'Wichita',
    state: 'KS',
    zip: '67202',
    phone: '(316) 512-1655',
    phoneTel: 'tel:+13165121655',
    hours: OFFICE_HOURS,
    lat: 37.6872,
    lng: -97.3301,
  },
  {
    slug: 'denver',
    mapId: 'denver-co',
    cardName: 'Denver (Greenwood Village), CO',
    footerLabel: 'Denver, CO',
    street: '5650 Greenwood Plaza Blvd Ste 145',
    city: 'Greenwood Village',
    state: 'CO',
    zip: '80111',
    phone: '(720) 227-6333',
    phoneTel: 'tel:+17202276333',
    hours: OFFICE_HOURS,
    lat: 39.6172,
    lng: -104.8897,
  },
  {
    slug: 'kansas-city',
    mapId: 'kansas-city-mo',
    cardName: 'Kansas City, MO',
    footerLabel: 'Kansas City, MO',
    street: '710 Central St Ste 40',
    city: 'Kansas City',
    state: 'MO',
    zip: '64105',
    phone: '(816) 945-4717',
    phoneTel: 'tel:+18169454717',
    hours: OFFICE_HOURS,
    lat: 39.0997,
    lng: -94.5786,
  },
  {
    slug: 'atlanta',
    mapId: 'jonesboro-ga',
    cardName: 'Jonesboro (Atlanta), GA',
    footerLabel: 'Atlanta, GA',
    street: '409 Arrowhead Blvd Suite B',
    city: 'Jonesboro',
    state: 'GA',
    zip: '30236',
    phone: MAIN_PHONE,
    phoneTel: MAIN_PHONE_TEL,
    hours: OFFICE_HOURS,
    lat: 33.5749,
    lng: -84.3786,
  },
  {
    slug: 'pensacola-fl',
    mapId: 'pensacola-fl',
    cardName: 'Pensacola, FL',
    footerLabel: 'Pensacola, FL',
    street: '545 Brent Lane #141',
    city: 'Pensacola',
    state: 'FL',
    zip: '32503',
    phone: MAIN_PHONE,
    phoneTel: MAIN_PHONE_TEL,
    hours: OFFICE_HOURS,
    lat: 30.475,
    lng: -87.218,
    licenseDisplay: 'FL License #CCC1337958',
  },
  {
    slug: 'oklahoma-city',
    mapId: 'oklahoma-city-ok',
    cardName: 'Oklahoma City, OK',
    footerLabel: 'Oklahoma City, OK',
    street: '201 Robert Kerr Ave #739',
    city: 'Oklahoma City',
    state: 'OK',
    zip: '73102',
    phone: MAIN_PHONE,
    phoneTel: MAIN_PHONE_TEL,
    hours: OFFICE_HOURS,
    lat: 35.4702,
    lng: -97.5169,
  },
];

/**
 * North Carolina has no published office address yet. The map shows a
 * statewide pin and /locations/ shows a "Burlington, NC" card; both point to
 * the locations hub until an NC office page exists.
 */
export const NC_PENDING = {
  mapId: 'north-carolina',
  mapName: 'North Carolina',
  cardName: 'Burlington, NC',
  address: 'Address forthcoming',
  mapAddress: 'Statewide — office address forthcoming',
  state: 'NC',
  lat: 35.7596,
  lng: -79.0193,
  hubUrl: '/locations/',
};

/* ------------------------------------------------------------------
 * State coverage. ACTIVE = physical office; LICENSED = serviced, no office.
 * ------------------------------------------------------------------ */
export const ACTIVE_STATES = ['TX', 'KS', 'CO', 'GA', 'NC', 'MO', 'FL', 'OK'] as const;
export const LICENSED_STATES = ['LA', 'SC', 'NE', 'MN', 'MS', 'AL', 'AR', 'TN', 'KY'] as const;

export const SERVED_STATE_COUNT = new Set<string>([...ACTIVE_STATES, ...LICENSED_STATES]).size;
