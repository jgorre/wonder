/**
 * Makes the outlines for the cattle drive's map (topics/cattle-drive/geo.ts) from Natural
 * Earth's 1:50m countries and states, which are in the public domain (naturalearthdata.com).
 *
 *   npx tsx scripts/us-outline.ts path/to/ne_50m_admin_0_countries.geojson path/to/ne_50m_admin_1_states_provinces.geojson
 *
 * The source files are not kept in the repo: fetch them from Natural Earth (or its GitHub
 * mirror, nvkelso/natural-earth-vector) when the map needs remaking. Each outline is one ring
 * of [longitude, latitude], thinned until no point is further than a pixel or so from the
 * true line at the size the map is drawn.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Pt = [number, number];
type Geo = { features: { properties: Record<string, string>; geometry: { type: string; coordinates: unknown } }[] };

const [countriesFile, statesFile] = process.argv.slice(2);
if (!countriesFile || !statesFile) throw new Error('usage: npx tsx scripts/us-outline.ts countries.geojson states.geojson');
const read = (f: string) => JSON.parse(readFileSync(f, 'utf8')) as Geo;

/** Every outer ring of a feature. */
function rings(geometry: { type: string; coordinates: unknown }): Pt[][] {
  if (geometry.type === 'Polygon') return [(geometry.coordinates as Pt[][])[0]];
  return (geometry.coordinates as Pt[][][]).map((poly) => poly[0]);
}
const area = (r: Pt[]) => Math.abs(r.reduce((sum, p, i) => sum + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) / 2;
const largest = (rs: Pt[][]) => rs.reduce((a, b) => (area(b) > area(a) ? b : a));

/** Douglas-Peucker, in degrees (longitude shortened to match latitude at 37° north). */
function thin(ring: Pt[], tol: number): Pt[] {
  const K = Math.cos((37 * Math.PI) / 180);
  const dist = (p: Pt, a: Pt, b: Pt) => {
    const [px, py, ax, ay, bx, by] = [p[0] * K, p[1], a[0] * K, a[1], b[0] * K, b[1]];
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2)) : 0;
    return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
  };
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const stack: [number, number][] = [[0, ring.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = dist(ring[i], ring[a], ring[b]);
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (worst > tol && at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return ring.filter((_, i) => keep[i]);
}

const countries = read(countriesFile);
const states = read(statesFile);
const usa = countries.features.find((f) => f.properties.ADMIN === 'United States of America' || f.properties.NAME === 'United States of America');
if (!usa) throw new Error('no United States in the countries file');
const state = (name: string) => {
  const f = states.features.find((s) => s.properties.name === name && (s.properties.iso_a2 === 'US' || s.properties.admin === 'United States of America'));
  if (!f) throw new Error(`no state ${name}`);
  return largest(rings(f.geometry));
};

const out: Record<string, Pt[]> = {
  US: thin(largest(rings(usa.geometry)), 0.05),
  TEXAS: thin(state('Texas'), 0.03),
  KANSAS: thin(state('Kansas'), 0.03),
};
const fmt = (r: Pt[]) => r.slice(0, -1).map(([x, y]) => `[${x.toFixed(2)},${y.toFixed(2)}]`).join(',');
const file = resolve('topics/cattle-drive/geo.ts');
writeFileSync(
  file,
  `/**
 * Outlines for the map, as rings of [longitude, latitude]: the contiguous United States, Texas
 * and Kansas. Made by scripts/us-outline.ts from Natural Earth's 1:50m data (public domain).
 * Do not edit by hand.
 */
export type LonLat = [number, number];
${Object.entries(out)
  .map(([name, r]) => `export const ${name}: LonLat[] = [${fmt(r)}];`)
  .join('\n')}
`,
);
console.log(Object.entries(out).map(([n, r]) => `${n}: ${r.length} points`).join(', '), '->', file);
