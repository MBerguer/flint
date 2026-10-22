import type { TrackDef } from '../../sim/track';

/** Development track: a rounded rectangle with a hill and a jump. Real tracks come from docs/RESEARCH.md. */
export const TEST_LOOP: TrackDef = {
  id: 'test-loop',
  name: 'Test Loop',
  width: 2,
  pieces: [
    { kind: 'straight', len: 4 },
    { kind: 'slope', len: 2, rise: 0.25 },
    { kind: 'gap', len: 1 },
    { kind: 'slope', len: 2, rise: -0.25 },
    { kind: 'straight', len: 2 },
    { kind: 'turn', dir: 'L', angle: 90, radius: 3 },
    { kind: 'straight', len: 4 },
    { kind: 'turn', dir: 'L', angle: 90, radius: 3 },
    { kind: 'straight', len: 11 },
    { kind: 'turn', dir: 'L', angle: 90, radius: 3 },
    { kind: 'straight', len: 4 },
    { kind: 'turn', dir: 'L', angle: 90, radius: 3 },
  ],
};
