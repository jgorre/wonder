/**
 * Makes the dot-matrix world map used in the pilot (topics/ai-chip/world.ts) from Natural
 * Earth's 1:110m land outline, which is in the public domain (naturalearthdata.com).
 *
 *   npx tsx scripts/world-dots.ts path/to/ne_110m_land.geojson
 *
 * The outline is not kept in the repo: fetch ne_110m_land.geojson from Natural Earth (or its
 * GitHub mirror, nvkelso/natural-earth-vector) when the map needs remaking. The map is a
 * staggered lattice of points, plain longitude by latitude, with Antarctica left off.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const COLS = 112;
const LAT_TOP = 80;
const LAT_BOTTOM = -57;

const src = process.argv[2];
if (!src) throw new Error('usage: npx tsx scripts/world-dots.ts path/to/ne_110m_land.geojson');
const geo = JSON.parse(readFileSync(src, 'utf8')) as { features: { geometry: { type: string; coordinates: unknown } }[] };

type Ring = [number, number][];
const polygons: Ring[][] = [];
for (const f of geo.features) {
  if (f.geometry.type === 'Polygon') polygons.push(f.geometry.coordinates as Ring[]);
  else if (f.geometry.type === 'MultiPolygon') polygons.push(...(f.geometry.coordinates as Ring[][]));
}

const inRing = (x: number, y: number, ring: Ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const land = (lon: number, lat: number) => polygons.some((rings) => inRing(lon, lat, rings[0]) && !rings.slice(1).some((hole) => inRing(lon, lat, hole)));

// A staggered lattice: every other row sits half a step along, and rows are packed closer than columns.
const step = 360 / COLS;
const rowStep = step * 0.866;
const rows: string[] = [];
let count = 0;
for (let r = 0; LAT_TOP - r * rowStep > LAT_BOTTOM; r++) {
  const lat = LAT_TOP - r * rowStep;
  let row = '';
  for (let col = 0; col < COLS; col++) {
    const lon = -180 + (col + (r % 2 ? 0.75 : 0.25)) * step;
    const on = land(lon, lat);
    row += on ? '#' : '.';
    if (on) count++;
  }
  rows.push(row);
}

const out = `/**
 * The world as a lattice of points: '#' is land. Made by scripts/world-dots.ts from Natural
 * Earth's 1:110m land outline (public domain, naturalearthdata.com). Plain longitude by
 * latitude, ${LAT_TOP}°N to ${-LAT_BOTTOM}°S, Antarctica left off. Odd rows sit half a step to the right.
 * ${count} points. Do not edit by hand: remake it with the script.
 */
export const WORLD_COLS = ${COLS};
/** Row spacing as a share of column spacing. */
export const WORLD_ROW_STEP = 0.866;
// prettier-ignore
export const WORLD_ROWS = [
${rows.map((r) => `  '${r}',`).join('\n')}
];
`;
writeFileSync(resolve('topics/ai-chip/world.ts'), out);
console.log(`${rows.length} rows x ${COLS} columns, ${count} points`);
console.log(rows.join('\n'));
