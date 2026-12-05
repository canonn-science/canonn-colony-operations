import type { BgsRow } from '../canonn-bgs.service';

/** Which part of the Canonn / CDSR Venn diagram a system sits in. */
export type VennRegion = 'canonn' | 'both' | 'cdsr';

export interface VennDot {
  row: BgsRow;
  region: VennRegion;
  x: number;
  y: number;
}

export interface VennLayout {
  dots: VennDot[];
  dotRadius: number;
  counts: Record<VennRegion, number>;
  /** Systems with neither faction present, which have no place in either circle. */
  outside: number;
}

export const VENN_WIDTH = 900;
export const VENN_HEIGHT = 540;
export const VENN_RADIUS = 260;
/** Circle centres: Canonn on the left, CDSR on the right. */
export const VENN_CANONN_X = 315;
export const VENN_CDSR_X = 585;
export const VENN_CENTRE_Y = 270;

const MAX_DOT_RADIUS = 7;
/** Keeps dots off the circle outlines. */
const EDGE_GAP = 5;

export function vennRegion(row: BgsRow): VennRegion | null {
  const canonn = row.canonnInfluence !== null;
  const cdsr = row.cdsrInfluence !== null;
  if (canonn && cdsr) return 'both';
  if (canonn) return 'canonn';
  return cdsr ? 'cdsr' : null;
}

/** Hex-grid points at the given spacing that lie inside a region, top to bottom. */
function gridPoints(region: VennRegion, spacing: number): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  const rowHeight = (spacing * Math.sqrt(3)) / 2;
  const inner = VENN_RADIUS - EDGE_GAP;
  const outer = VENN_RADIUS + EDGE_GAP;
  for (let line = 0, y = VENN_CENTRE_Y - VENN_RADIUS; y <= VENN_CENTRE_Y + VENN_RADIUS; line++, y += rowHeight) {
    for (let x = VENN_CANONN_X - VENN_RADIUS + (line % 2) * (spacing / 2); x <= VENN_CDSR_X + VENN_RADIUS; x += spacing) {
      const left = Math.hypot(x - VENN_CANONN_X, y - VENN_CENTRE_Y);
      const right = Math.hypot(x - VENN_CDSR_X, y - VENN_CENTRE_Y);
      const inside =
        region === 'both'
          ? left <= inner && right <= inner
          : region === 'canonn'
            ? left <= inner && right >= outer
            : right <= inner && left >= outer;
      if (inside) points.push({ x, y });
    }
  }
  return points;
}

/** `count` positions spread evenly over a region, at the widest spacing that holds them all. */
function spread(region: VennRegion, count: number): { points: { x: number; y: number }[]; spacing: number } {
  let spacing = 40;
  let grid = gridPoints(region, spacing);
  while (grid.length < count) {
    spacing *= 0.95;
    grid = gridPoints(region, spacing);
  }
  return { points: Array.from({ length: count }, (_, i) => grid[Math.floor(((i + 0.5) * grid.length) / count)]), spacing };
}

/** One dot per system in the region matching who is present there, alphabetical from the top. */
export function layoutVenn(rows: readonly BgsRow[]): VennLayout {
  const members: Record<VennRegion, BgsRow[]> = { canonn: [], both: [], cdsr: [] };
  let outside = 0;
  for (const row of rows) {
    const region = vennRegion(row);
    if (region) members[region].push(row);
    else outside++;
  }

  const dots: VennDot[] = [];
  let dotRadius = MAX_DOT_RADIUS;
  for (const region of ['canonn', 'both', 'cdsr'] as const) {
    const list = members[region].sort((a, b) => a.systemName.localeCompare(b.systemName));
    if (list.length === 0) continue;
    const { points, spacing } = spread(region, list.length);
    dotRadius = Math.min(dotRadius, spacing * 0.42);
    list.forEach((row, i) => dots.push({ row, region, ...points[i] }));
  }

  return {
    dots,
    dotRadius,
    counts: { canonn: members.canonn.length, both: members.both.length, cdsr: members.cdsr.length },
    outside,
  };
}
