import { ClinicalTrial } from '../models/types.js';

export interface LatLng { lat: number; lng: number }

/** Great-circle distance in miles */
export function haversineMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** [abbreviation, name, approximate centroid lat, lng] */
export const US_STATES: ReadonlyArray<readonly [string, string, number, number]> = [
  ['AL', 'Alabama', 32.8, -86.8], ['AK', 'Alaska', 64.2, -152.5], ['AZ', 'Arizona', 34.2, -111.7], ['AR', 'Arkansas', 34.9, -92.4],
  ['CA', 'California', 37.2, -119.4], ['CO', 'Colorado', 39.0, -105.5], ['CT', 'Connecticut', 41.6, -72.7], ['DE', 'Delaware', 39.0, -75.5],
  ['DC', 'District of Columbia', 38.9, -77.0], ['FL', 'Florida', 28.6, -82.4], ['GA', 'Georgia', 32.7, -83.4], ['HI', 'Hawaii', 20.3, -156.4],
  ['ID', 'Idaho', 44.4, -114.6], ['IL', 'Illinois', 40.0, -89.2], ['IN', 'Indiana', 39.9, -86.3], ['IA', 'Iowa', 42.1, -93.5],
  ['KS', 'Kansas', 38.5, -98.4], ['KY', 'Kentucky', 37.5, -85.3], ['LA', 'Louisiana', 31.1, -92.0], ['ME', 'Maine', 45.4, -69.2],
  ['MD', 'Maryland', 39.0, -76.8], ['MA', 'Massachusetts', 42.3, -71.8], ['MI', 'Michigan', 44.3, -85.4], ['MN', 'Minnesota', 46.3, -94.3],
  ['MS', 'Mississippi', 32.7, -89.7], ['MO', 'Missouri', 38.4, -92.5], ['MT', 'Montana', 47.0, -109.6], ['NE', 'Nebraska', 41.5, -99.8],
  ['NV', 'Nevada', 39.3, -116.6], ['NH', 'New Hampshire', 43.7, -71.6], ['NJ', 'New Jersey', 40.2, -74.7], ['NM', 'New Mexico', 34.4, -106.1],
  ['NY', 'New York', 42.9, -75.5], ['NC', 'North Carolina', 35.6, -79.4], ['ND', 'North Dakota', 47.5, -100.5], ['OH', 'Ohio', 40.3, -82.8],
  ['OK', 'Oklahoma', 35.6, -97.5], ['OR', 'Oregon', 43.9, -120.6], ['PA', 'Pennsylvania', 40.9, -77.8], ['RI', 'Rhode Island', 41.7, -71.5],
  ['SC', 'South Carolina', 33.9, -80.9], ['SD', 'South Dakota', 44.4, -100.2], ['TN', 'Tennessee', 35.9, -86.4], ['TX', 'Texas', 31.5, -99.3],
  ['UT', 'Utah', 39.3, -111.7], ['VT', 'Vermont', 44.1, -72.7], ['VA', 'Virginia', 37.5, -78.9], ['WA', 'Washington', 47.4, -120.5],
  ['WV', 'West Virginia', 38.6, -80.6], ['WI', 'Wisconsin', 44.6, -89.9], ['WY', 'Wyoming', 43.0, -107.5], ['PR', 'Puerto Rico', 18.2, -66.4]
];

const STATE_BY_KEY = new Map<string, (typeof US_STATES)[number]>();
for (const s of US_STATES) {
  STATE_BY_KEY.set(s[0].toLowerCase(), s);
  STATE_BY_KEY.set(s[1].toLowerCase(), s);
}

/** "ca" / "California" → "California" (ClinicalTrials.gov spells states out). Undefined when not a US state. */
export function normalizeState(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  return STATE_BY_KEY.get(input.trim().toLowerCase())?.[1];
}

export function stateAbbr(name: string | undefined | null): string | undefined {
  if (!name) return undefined;
  return STATE_BY_KEY.get(name.trim().toLowerCase())?.[0];
}

export function stateCentroid(input: string | undefined | null): LatLng | undefined {
  if (!input) return undefined;
  const s = STATE_BY_KEY.get(input.trim().toLowerCase());
  return s ? { lat: s[2], lng: s[3] } : undefined;
}

export function isUS(country: string | undefined): boolean {
  return /^(united states|usa|us)$/i.test((country ?? '').trim());
}

/**
 * ZIP → coordinates, learned from the study sites themselves: every US
 * site ClinicalTrials.gov lists carries both a ZIP and a geo point, so the
 * registry doubles as a geocoder for the places trials actually run. Exact
 * ZIPs first, then the 3-digit prefix (a sectional centre, ~30 miles).
 */
export class ZipIndex {
  private zip5 = new Map<string, LatLng>();
  private zip3 = new Map<string, { lat: number; lng: number; n: number }>();

  constructor(trials: ClinicalTrial[]) {
    for (const trial of trials) {
      for (const loc of trial.locations ?? []) {
        if (!loc.zip || loc.lat === undefined || loc.lng === undefined || !isUS(loc.country)) continue;
        const zip = loc.zip.trim().slice(0, 5);
        if (!/^\d{5}$/.test(zip)) continue;
        if (!this.zip5.has(zip)) this.zip5.set(zip, { lat: loc.lat, lng: loc.lng });
        const agg = this.zip3.get(zip.slice(0, 3)) ?? { lat: 0, lng: 0, n: 0 };
        agg.lat += loc.lat; agg.lng += loc.lng; agg.n += 1;
        this.zip3.set(zip.slice(0, 3), agg);
      }
    }
  }

  get size(): number { return this.zip5.size; }

  lookup(zipInput: string | undefined): (LatLng & { precision: 'zip' | 'zip3' }) | undefined {
    const zip = (zipInput ?? '').trim().slice(0, 5);
    if (!/^\d{5}$/.test(zip)) return undefined;
    const exact = this.zip5.get(zip);
    if (exact) return { ...exact, precision: 'zip' };
    const area = this.zip3.get(zip.slice(0, 3));
    if (area) return { lat: area.lat / area.n, lng: area.lng / area.n, precision: 'zip3' };
    return undefined;
  }
}

export interface ResolvedLocation extends LatLng {
  label: string;
  precision: 'point' | 'zip' | 'zip3' | 'state';
}

/** Resolve whatever the visitor gave us (coordinates, ZIP or state) to a point */
export function resolveLocation(
  input: { lat?: number; lng?: number; zip?: string; state?: string },
  zipIndex: ZipIndex
): ResolvedLocation | undefined {
  if (typeof input.lat === 'number' && typeof input.lng === 'number' && Number.isFinite(input.lat) && Number.isFinite(input.lng)
    && Math.abs(input.lat) <= 90 && Math.abs(input.lng) <= 180) {
    return { lat: input.lat, lng: input.lng, label: 'your location', precision: 'point' };
  }
  const byZip = zipIndex.lookup(input.zip);
  if (byZip) return { lat: byZip.lat, lng: byZip.lng, precision: byZip.precision, label: byZip.precision === 'zip' ? `ZIP ${input.zip!.trim().slice(0, 5)}` : `the ${input.zip!.trim().slice(0, 3)}xx ZIP area` };
  const centroid = stateCentroid(input.state);
  if (centroid) return { ...centroid, precision: 'state', label: normalizeState(input.state)! };
  return undefined;
}
