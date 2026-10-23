# Review notes

Corrections from the human reviewer, newest first. They override DESIGN.md and BACKLOG.md.

## Review 1 (after T015)

- Good: the sim is clean and tested. Track walk, physics, rails, laps, race flow and results all work headless.
- The screen does not match the sim. The plateau is never drawn (T101), the road has dark triangles (T102), and
  only the player car is drawn (T103). Tests passed because no test looked at those things. From now on every
  visible change needs a `probe()` assertion on the thing it draws, not just `pixelStats()`.
- Sim and render must share constants. If the sim says the road is at z = 6, the mesh must be at z = 6. Put shared
  numbers in `src/data/tuning.ts` and import them in both places.
- Do not write a comment that says the code does X when it does Y (`plateauTop` said "6 + level * 6" and returned
  `level * 6`). If you change behaviour, change the comment in the same edit.
