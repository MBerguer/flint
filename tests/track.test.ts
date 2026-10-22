import { describe, expect, it } from 'vitest';
import { buildTrack, projectOnTrack, TILE } from '../src/sim/track';
import { TEST_LOOP } from '../src/data/tracks/test-loop';

describe('buildTrack', () => {
  const track = buildTrack(TEST_LOOP);

  it('closes the loop', () => {
    expect(track.closureError).toBeLessThan(0.05);
    expect(track.headingError).toBeLessThan(1e-6);
  });

  it('has the expected length', () => {
    const straights = (4 + 2 + 1 + 2 + 2 + 4 + 11 + 4) * TILE;
    const turns = 4 * (Math.PI / 2) * 3 * TILE;
    expect(track.length).toBeCloseTo(straights + turns, 3);
  });

  it('marks the gap', () => {
    expect(track.samples.some((s) => s.gap)).toBe(true);
  });
});

describe('projectOnTrack', () => {
  const track = buildTrack(TEST_LOOP);

  it('puts a centerline point on the road with zero lateral offset', () => {
    const smp = track.samples[123]!;
    const p = projectOnTrack(track, smp.pos);
    expect(p.index).toBe(123);
    expect(Math.abs(p.lateral)).toBeLessThan(1e-9);
    expect(p.onRoad).toBe(true);
  });

  it('flags a point far outside the road', () => {
    const p = projectOnTrack(track, { x: 0, y: -100 });
    expect(p.onRoad).toBe(false);
  });
});
