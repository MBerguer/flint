import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { MINIMAP_SIZE, minimapPoint } from '../src/ui/minimap';

/** The minimap draws the centreline in isometric view, fitted into the canvas with a margin. */
describe('minimap projection', () => {
  const track = buildTrackFromSpec(CHEM6_1);
  const pts = track.samples.map((s) => minimapPoint(track, s.pos.x, s.pos.y));

  it('keeps every centreline point inside the canvas', () => {
    for (const p of pts) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(MINIMAP_SIZE);
      expect(p.y).toBeLessThanOrEqual(MINIMAP_SIZE);
    }
  });

  it('uses most of the canvas width', () => {
    const xs = pts.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(MINIMAP_SIZE * 0.7);
  });
});
