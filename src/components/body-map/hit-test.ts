import { BODY_FIGURES, BODY_REGIONS, type BodyRegion, type BodyView } from "./shapes";

/**
 * Which region did a tap land on? The map is drawn from the traced outlines in
 * shapes.ts, so the same outlines answer the question: no touch handlers on the
 * SVG shapes themselves (react-native-svg's per-shape press support is uneven
 * between native and web), just one press target over each figure and this.
 *
 * Coordinates are in the figure's viewBox units (BODY_VIEWBOX). A tap inside a
 * muscle picks that muscle's region. A tap in a gap or just outside picks the
 * nearest region within `slop`, which is what makes thin muscles (calves,
 * forearms) comfortable to hit with a thumb.
 */

type Ring = {
  region: BodyRegion;
  /** x0, y0, x1, y1, ... */
  pts: number[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const NUM = /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g;

function parseRings(region: BodyRegion, d: string): Ring[] {
  return d
    .split("M")
    .filter((sub) => sub.length > 0)
    .map((sub) => {
      const pts: number[] = [];
      for (const m of sub.matchAll(NUM)) pts.push(parseFloat(m[1]), parseFloat(m[2]));
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < pts.length; i += 2) {
        minX = Math.min(minX, pts[i]);
        maxX = Math.max(maxX, pts[i]);
        minY = Math.min(minY, pts[i + 1]);
        maxY = Math.max(maxY, pts[i + 1]);
      }
      return { region, pts, minX, minY, maxX, maxY };
    });
}

const RINGS: Record<BodyView, Ring[]> = {
  front: BODY_REGIONS.flatMap((r) => parseRings(r, BODY_FIGURES.front.regions[r])),
  back: BODY_REGIONS.flatMap((r) => parseRings(r, BODY_FIGURES.back.regions[r])),
};

function inside(ring: Ring, x: number, y: number): boolean {
  const { pts } = ring;
  let hit = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const xi = pts[i];
    const yi = pts[i + 1];
    const xj = pts[j];
    const yj = pts[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function distanceToRing(ring: Ring, x: number, y: number): number {
  const { pts } = ring;
  let best = Infinity;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const ax = pts[j];
    const ay = pts[j + 1];
    const bx = pts[i];
    const by = pts[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
    best = Math.min(best, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return best;
}

export function regionAt(view: BodyView, x: number, y: number, slop = 7): BodyRegion | null {
  const rings = RINGS[view];
  for (const ring of rings) {
    if (x < ring.minX || x > ring.maxX || y < ring.minY || y > ring.maxY) continue;
    if (inside(ring, x, y)) return ring.region;
  }
  let nearest: BodyRegion | null = null;
  let nearestDistance = slop;
  for (const ring of rings) {
    if (x < ring.minX - slop || x > ring.maxX + slop || y < ring.minY - slop || y > ring.maxY + slop) continue;
    const d = distanceToRing(ring, x, y);
    if (d <= nearestDistance) {
      nearestDistance = d;
      nearest = ring.region;
    }
  }
  return nearest;
}
