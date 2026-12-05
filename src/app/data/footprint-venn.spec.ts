import type { BgsRow } from '../canonn-bgs.service';
import { VENN_CANONN_X, VENN_CDSR_X, VENN_CENTRE_Y, VENN_RADIUS, layoutVenn } from './footprint-venn';

const row = (systemName: string, canonnInfluence: number | null, cdsrInfluence: number | null): BgsRow =>
  ({ systemName, canonnInfluence, cdsrInfluence }) as BgsRow;

describe('layoutVenn', () => {
  it('sorts systems into regions by who is present', () => {
    const layout = layoutVenn([row('A', 10, null), row('B', 10, 20), row('C', null, 0), row('D', null, null)]);
    expect(layout.counts).toEqual({ canonn: 1, both: 1, cdsr: 1 });
    expect(layout.outside).toBe(1);
    expect(layout.dots.map(d => [d.row.systemName, d.region])).toEqual([['A', 'canonn'], ['B', 'both'], ['C', 'cdsr']]);
  });

  it('keeps every dot of a crowded diagram inside its region, none stacked', () => {
    const rows = Array.from({ length: 3000 }, (_, i) => row(`S${i}`, i % 3 === 2 ? null : 10, i % 3 === 0 ? null : 10));
    const { dots } = layoutVenn(rows);
    expect(dots.length).toBe(3000);
    expect(new Set(dots.map(d => `${d.x},${d.y}`)).size).toBe(3000);
    for (const dot of dots) {
      const inCanonn = Math.hypot(dot.x - VENN_CANONN_X, dot.y - VENN_CENTRE_Y) < VENN_RADIUS;
      const inCdsr = Math.hypot(dot.x - VENN_CDSR_X, dot.y - VENN_CENTRE_Y) < VENN_RADIUS;
      expect([inCanonn, inCdsr]).toEqual([dot.region !== 'cdsr', dot.region !== 'canonn']);
    }
  });
});
