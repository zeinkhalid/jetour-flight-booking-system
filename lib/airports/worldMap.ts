/**
 * Geographically calibrated equirectangular dot-matrix world map engine.
 * Projects WGS84 (lat, lon) coordinates and rasterizes world landmasses onto
 * a regular dot grid (inspired by Swiss editorial / Labs-Atlas cartography).
 */

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 460;

const LON_MIN = -168;
const LON_MAX = 180;
const LAT_MIN = -56;
const LAT_MAX = 78;

export function project(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_WIDTH;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_HEIGHT;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

function unproject(x: number, y: number): { lat: number; lon: number } {
  const lon = LON_MIN + (x / MAP_WIDTH) * (LON_MAX - LON_MIN);
  const lat = LAT_MAX - (y / MAP_HEIGHT) * (LAT_MAX - LAT_MIN);
  return { lat, lon };
}

// Simplified natural-earth geographic polygons ([lon, lat] pairs) for crisp dot-matrix rasterization.
const LAND_POLYGONS: readonly (readonly [number, number][])[] = [
  // North America + Central America
  [
    [-166, 65], [-162, 70], [-140, 70], [-125, 70], [-110, 68], [-94, 68], [-82, 63],
    [-90, 57], [-79, 53], [-78, 61], [-64, 60], [-55, 52], [-60, 45], [-70, 42],
    [-75, 35], [-81, 31], [-80, 25], [-83, 29], [-90, 29], [-97, 26], [-97, 19],
    [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-78, 8], [-80, 7], [-85, 10],
    [-92, 15], [-104, 19], [-110, 24], [-114, 31], [-120, 34], [-124, 40], [-125, 49],
    [-135, 57], [-150, 60], [-162, 56], [-166, 60],
  ],
  // Canadian Arctic Archipelago
  [[-124, 73], [-100, 74], [-80, 73], [-76, 67], [-95, 69], [-118, 70]],
  // Greenland
  [[-52, 60], [-42, 60], [-22, 70], [-18, 78], [-45, 78], [-62, 75], [-55, 68]],
  // Cuba & Caribbean
  [[-84, 22], [-74, 20], [-76, 19], [-84, 21]],
  // South America
  [
    [-78, 9], [-72, 11], [-62, 10], [-50, 1], [-35, -6], [-38, -14], [-41, -22],
    [-48, -26], [-53, -34], [-62, -39], [-66, -45], [-68, -54], [-74, -52],
    [-73, -40], [-71, -30], [-70, -18], [-81, -5], [-79, 2],
  ],
  // UK & Ireland
  [[-10, 52], [-6, 51], [1, 51], [1, 55], [-3, 58], [-7, 57], [-10, 54]],
  // Iceland
  [[-24, 64], [-14, 64], [-14, 66], [-23, 66]],
  // Continental Europe & Scandinavia
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 57], [5, 60],
    [10, 64], [18, 69], [28, 71], [32, 69], [28, 65], [22, 60], [28, 60], [22, 55],
    [14, 54], [25, 55], [40, 56], [42, 46], [30, 46], [28, 41], [23, 37], [19, 40],
    [15, 38], [12, 42], [13, 45], [8, 44], [3, 42], [-1, 37], [-6, 36],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-10, 31], [-5, 36], [10, 37], [12, 33], [24, 32],
    [33, 31], [38, 22], [43, 12], [51, 11], [45, 2], [40, -5], [40, -15],
    [35, -24], [28, -33], [18, -34], [14, -22], [12, -6], [9, 4], [2, 6],
    [-8, 5], [-15, 10],
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [47, -14]],
  // Middle East & Asia (Eurasia East)
  [
    [27, 41], [40, 42], [42, 56], [58, 68], [72, 72], [104, 76], [138, 72],
    [172, 66], [164, 58], [156, 51], [142, 54], [136, 44], [129, 35], [126, 38],
    [122, 40], [118, 38], [122, 31], [118, 24], [110, 20], [108, 12], [104, 10],
    [101, 13], [103, 1], [100, 6], [97, 16], [90, 22], [80, 14], [77, 8],
    [72, 20], [67, 25], [56, 26], [59, 22], [53, 16], [44, 13], [39, 21],
    [35, 30], [36, 36], [27, 37],
  ],
  // Sri Lanka
  [[80, 6], [82, 7], [81, 10], [79, 8]],
  // Japan
  [[130, 31], [136, 34], [141, 36], [142, 41], [145, 44], [141, 45], [139, 39], [133, 35], [129, 33]],
  // Taiwan
  [[120, 22], [122, 23], [122, 25], [120, 24]],
  // Philippines (Luzon, Visayas, Mindanao)
  [[120, 18], [123, 18], [124, 13], [126, 7], [122, 6], [121, 10], [119, 14]],
  // Sumatra & Java
  [[95, 5], [106, -6], [114, -8], [113, -9], [103, -6], [95, 2]],
  // Borneo
  [[109, 1], [117, 6], [119, 1], [116, -4], [110, -3]],
  // Sulawesi / New Guinea
  [[131, -2], [141, -3], [150, -10], [142, -9], [133, -5]],
  // Australia
  [
    [114, -22], [122, -18], [130, -12], [136, -12], [142, -11], [146, -18],
    [153, -26], [151, -34], [147, -38], [140, -38], [135, -34], [129, -32],
    [115, -34], [113, -26],
  ],
  // Tasmania
  [[145, -41], [148, -41], [147, -43], [145, -43]],
  // New Zealand
  [[167, -46], [172, -43], [178, -37], [174, -35], [171, -41], [166, -45]],
];

function pointInPolygon(lon: number, lat: number, poly: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lon: number, lat: number): boolean {
  return LAND_POLYGONS.some((poly) => pointInPolygon(lon, lat, poly));
}

export type MapDot = { x: number; y: number };

let cachedDots: MapDot[] | null = null;

/** Generates the crisp regular dot-matrix world map (memoized). */
export function getWorldDots(step = 9.5): MapDot[] {
  if (cachedDots && step === 9.5) return cachedDots;
  const dots: MapDot[] = [];
  for (let y = 10; y <= MAP_HEIGHT - 10; y += step) {
    for (let x = 10; x <= MAP_WIDTH - 10; x += step) {
      const { lat, lon } = unproject(x, y);
      if (isLand(lon, lat)) {
        dots.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
      }
    }
  }
  if (step === 9.5) cachedDots = dots;
  return dots;
}

/** Smooth curved flight vector path between two projected map coordinates. */
export function routeArcPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  lift = 0.16
): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - Math.min(95, dist * lift);
  return `M ${from.x} ${from.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${to.x} ${to.y}`;
}
