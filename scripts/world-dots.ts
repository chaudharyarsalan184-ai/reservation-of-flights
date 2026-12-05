/**
 * Builds public/hero/world-dots.svg, the dotted world map behind the home hero, from the
 * Natural Earth 1:110m land polygons (public domain, https://www.naturalearthdata.com/):
 *
 *   node scripts/world-dots.ts <path to ne_110m_land.geojson>
 *
 * Every point of a regular lat/lon grid that falls on land becomes one dot. The map is an
 * equirectangular crop (the Americas to India) described by src/lib/hero-map-box.json, which the
 * hero component reads so its flight routes line up with the dots. The SVG is committed; re-run
 * only to change the grid or the crop.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BOX = JSON.parse(readFileSync(join(root, 'src', 'lib', 'hero-map-box.json'), 'utf8')) as {
  lonMin: number;
  lonMax: number;
  latMax: number;
  latMin: number;
};
const STEP = 2; // degrees between dots

type Ring = [number, number][];
type Polygon = Ring[];
interface Feature {
  geometry:
    { type: 'Polygon'; coordinates: Polygon } | { type: 'MultiPolygon'; coordinates: Polygon[] };
}

const src = process.argv[2] ?? '';
if (!src) {
  console.error('Usage: node scripts/world-dots.ts <path to ne_110m_land.geojson>');
  process.exit(1);
}

const features = (JSON.parse(readFileSync(src, 'utf8')) as { features: Feature[] }).features;
const polygons: { rings: Polygon; box: [number, number, number, number] }[] = [];
for (const f of features) {
  const list = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const rings of list) {
    const xs = rings[0]!.map((p) => p[0]);
    const ys = rings[0]!.map((p) => p[1]);
    polygons.push({
      rings,
      box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    });
  }
}

/** Ray casting: is the point inside the ring? */
function inRing(lon: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function onLand(lon: number, lat: number): boolean {
  for (const { rings, box } of polygons) {
    if (lon < box[0] || lat < box[1] || lon > box[2] || lat > box[3]) continue;
    // Inside the outer ring and not inside a hole (lakes, inland seas).
    if (inRing(lon, lat, rings[0]!) && !rings.slice(1).some((hole) => inRing(lon, lat, hole)))
      return true;
  }
  return false;
}

// One <path> of zero-length, round-capped segments: each "h0" paints one dot.
let d = '';
let count = 0;
for (let lat = BOX.latMax - STEP / 2; lat > BOX.latMin; lat -= STEP) {
  let prevX: number | null = null;
  for (let lon = BOX.lonMin + STEP / 2; lon < BOX.lonMax; lon += STEP) {
    if (!onLand(lon, lat)) continue;
    const x = lon - BOX.lonMin;
    d += prevX === null ? `M${x} ${BOX.latMax - lat}h0` : `m${x - prevX} 0h0`;
    prevX = x;
    count++;
  }
}

const w = BOX.lonMax - BOX.lonMin;
const h = BOX.latMax - BOX.latMin;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="#a9c8ff" stroke-width="0.82" stroke-linecap="round"/></svg>`;
const out = join(root, 'public', 'hero', 'world-dots.svg');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, svg);
console.log(`${count} land dots, ${svg.length} bytes -> ${out}`);
