# Art target: Chem VI, measured from the SNES reference

References (local only, never shipped, never copied into assets): `docs/reference/snes-start-grid.png`,
`docs/reference/snes-race-hd.webp`, `docs/reference/snes-2p.png`. Every number below was read off those
frames. A screenshot of ours must match these at a glance when placed side by side.

## Camera and scale

- A car is about 13% of the screen width on the native 4:3 frame. At 16:9 that means about 22 world units
  fit vertically (car length 3.2). Our old camera showed 70 units: cars were 3% of the screen. Too far.
- The road (rail to rail) fills about 45% of the screen height. The plateau wall below it fills 30 to 40%.
- The camera leads the car in its direction of travel so the road ahead is visible.

## Road surface

- Almost black (`#0b0607`), slightly glossy.
- Thin red lines (`#7a0d12`, a little emissive) form a diamond grid aligned with the world axes, one line
  every 3 world units in both directions. The grid is the single most recognisable thing on this planet.
- Start/finish: a black and white checkerboard band across the full road width, squares of 1 unit, 2 rows.

## Edges

- Curb: a grey metal strip along both road edges, about 0.7 high and 0.6 wide, bevelled.
- Red studs on top of the curb: small glowing red domes, one every 1.2 units.
- Spikes: silver cones (radius 0.25, length 1.0) pointing outwards and down from the curb, one every 2 units.

## Plateau wall (the cliff below every road edge)

- Height: the road sits about 14 units above the ground. The wall is the visual mass of the scene.
- Built from columns: silver cylinders (radius 1.0, height about 4) stacked in 3 tiers, each with a pair of red
  lights and a red emblem plate, separated by narrower mustard-brown square pillars. Columns every 2.4 units.
- Ground far below: mustard (`#a8841e`) with darker industrial pipes and tanks.

## Props

- Tall pylons at the road edge with a red "up arrow" sign. Gun turrets (dome with two barrels and a red eye)
  on some corners. Torch posts with a live flame and point light.

## Cars

- Chunky monster-truck proportions: wheels with radius about 0.55 of the body height, tyres wider than the
  body, chrome bumper, glossy paint with clear coat, dark windows. The buggy, tank and hovercraft keep their
  own silhouettes but use the same chunky scale.
- Damaged cars trail grey smoke puffs. The position label ("1ST", "2ND", "3RD", "4TH") floats above each car
  in a pink pixel font.

## HUD (pixel font: Press Start 2P or similar, bundled locally)

- Top left: minimap, the track centreline drawn as a thick light-grey line (no grid, no box), with a dot per car
  in the car's colour.
- Top centre: three icons (forward weapon, drop weapon, boost) each with its charge count.
- Top right: "LAPS n" in large white pixel letters, armor spheres below in green.
- 2P: horizontal split, P1 top, P2 bottom, each half with the same HUD.
