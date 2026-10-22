# Rock n' Roll Racing (SNES, 1993): Design Reference

Reference for a 1:1 rebuild (scenery and gameplay) using original 3D/procedural assets and original music.
Primary target: the **North American SNES retail release** (Silicon & Synapse / Interplay, June 1993).
Other versions are covered in section 9.

Conventions used in this document:

- **Sourced** facts carry a source tag like `[SW]`, `[KOR]`, `[MAN]`. The tag key is in section 11.
- **Observed** facts come from looking at map rips or the manual scans, tagged `[VGM]` or `[MAN-img]`.
- **Estimate** marks any number derived by me, never stated by a source.
- Where nothing was found, the item is listed in section 10 (Unknown / conflicting). No numbers were invented.

---

## 1. Game structure

### 1.1 Core loop

1. Start a championship ("New Game"), pick 1 or 2 players, pick difficulty, pick a driver, buy a first car. [MAN]
2. Main screen (between races) gives access to: Start Race, the equipment shop, the advancement bay, the car dealer, and the options/password screen. [MAN]
3. Each race: 4 cars, 4 laps. [WP] [SR]
4. The top three finishers get points and prize money. Money buys cars, equipment and ammo. Points unlock the next division / planet. [MAN] [KOR]

### 1.2 Planets (in order)

| # | Planet | Local driver (the "boss") | Boss car | Races per division | Points to advance (per division) | Tracks (SNES) |
|---|---|---|---|---|---|---|
| 1 | Chem VI | Viper MacKay | Marauder | 8 | 1600 | 4 |
| 2 | Drakonis | Grinder X19 | Air Blade | 10 | 2000 | 5 |
| 3 | Bogmire | Ragewortt | Battle Trak | 12 | 2900 | 6 |
| 4 | New Mojave | Roadkill Kelly | Battle Trak | 14 | 3200 | 7 |
| 5 | Nho (also written N.H.O.) | Butcher Icebone | Havac | 14 | 3200 | 7 |
| 6 | Inferno | J.B. Slash | Havac | 14 | 3200 | 7 |

Sources: drivers, cars, races, points [SW-walk] [KOR] (KOR lacks Inferno; SW gives it). Track counts [VGM].

Observations:

- Races per division = 2 x number of tracks on every planet, so each track is raced exactly twice per season. (Derived from [SW-walk] + [VGM]; the exact race order within a season is unknown.)
- On SNES, Division A reuses the same tracks as Division B. [SASQ] [VGM: rips are labelled "Divisions B & A"]
- Points needed is the same number for Division B and Division A on a planet. [KOR]
- Minimum wins needed: Chem VI 4 of 8, Drakonis 5 of 10, Bogmire 8 of 12 (7.25 rounded up), New Mojave / Nho / Inferno 8 of 14. (Estimate: arithmetic on 400 points per win; mixing places changes it.)

### 1.3 Divisions and seasons

- Every planet has two divisions. You arrive in **Division B**; enough points promote you to **Division A**; enough points in Division A send you to the next planet. [MAN] [WP]
- One division = one "season" of N races. Score resets to zero at the start of every division. [MAN]
- **Early advancement**: as soon as your score reaches the target you may go to "Bay 2" (Captain Braddock) and "Advance a level" before the season ends. If you do not, the officials advance you automatically at season end. [MAN] Advancing early starts a new season. [WP]
- Guides recommend finishing all races anyway for the extra money. [SW-walk] [KOR] [MAN hint page]
- Division A is "slightly" harder, and one of the twins can switch to the current car model. [KOR]
- In the leaked beta there were no divisions: one pass through all tracks per planet. [SW-beta]

### 1.4 Points and prize money per race

| Place | Points | Prize | Manual's trophy name |
|---|---|---|---|
| 1st | 400 | $10,000 | Gemini Gold Trophy |
| 2nd | 200 | $7,000 | Silver Atlas Trophy |
| 3rd | 100 | $4,000 | Blue Ribbon |
| 4th | 0 | $0 | ("you need more practice") |

Sources: [MAN] [SW-walk] [KOR]. Beta paid $10,000 / $5,000 / $2,000. [SW-beta]

In-race money (all versions of the guides agree):

| Bonus | Amount | Trigger |
|---|---|---|
| Money pickup | $1,000 each | Drive over the money item on the track. [MAN] [KOR] |
| Attack bonus | $1,000 | Deliver the finishing blow that destroys an opponent with a forward weapon or a mine. [KOR] [WP] |
| Lapping bonus | $5,000 | Lap the last-placed car (KOR: while in first place; SW: lap the last car **and** finish first). [KOR] [SW-walk] |

Note: KOR says a Bear Claw Mine kill gives **no** attack bonus, while a KO Scatterpack kill does. [KOR]

### 1.5 Failing a division

- If the season ends without enough points, you replay the same division from zero points. Money, car and upgrades are kept. [MAN] [WP] [SR]
- There is no game over for failing. (Inferred from the above; no source mentions lives or a fail state.)

### 1.6 Difficulty levels

| Level | Planets reachable | Notes |
|---|---|---|
| Rookie | 1 to 3 (Chem VI, Drakonis, Bogmire) | Manual: "you can't win the game" on Rookie. [MAN] |
| Veteran | 1 to 5 (up to Nho) | Winning all 5 planets wins the Indianapolis Super Cup. [MAN] |
| Warrior | 1 to 6 (adds Inferno, the "bonus planet") | "Toughest computer play". Beating Slash on Warrior makes you the grand champion. [MAN] |

Sources: [SW-walk] [KOR] [SR] [MAN]. AI on Warrior is described as "very hostile" and fires a lot at the start. [D9]
No source gives numeric AI parameters per difficulty.

### 1.7 Championship end

- Reach the points target in the last allowed planet's Division A, then go to Captain Braddock to see the ending. [SW-walk]
- On Veteran the game ends after Nho; on Warrior after Inferno. [MAN]
- Content of the ending sequence: not documented in any source found (see section 10).
- Planet-to-planet transition: a "space travel" animation plays (absent in the beta). [SW-beta] [KOR "watch the animation"]

### 1.8 Password system

- Shown at the bottom of the F/X (options) screen. A new password is generated when a new division starts or a division is replayed. [MAN] [WP]
- Format: 12 characters, shown as three groups of 4. Character grid on the entry screen: letters and digits plus symbols; CLR clears, END confirms. [MAN] [WP]
- Encodes: driver, car type and colour, weapons and part upgrades, planet, division, difficulty, money. [WP]
- Restores the game at the **start** of the division in which it was issued. [MAN]
- Money cap: $999,990; higher amounts are truncated to the low six digits (e.g. $1,002,000 becomes $2,000). [WP]
- 2P: each player has a password. The game uses the lowest difficulty / earliest planet and division of the two passwords as the base. [WP]
- Bad passwords from a fan generator can load "glitch planets" after Inferno. [WP]
- GBA version uses battery/EEPROM saves (6 slots) in place of passwords. [WP] [SASQ]

### 1.9 Game modes

**Championship ("New Game")**, 1 or 2 players. [MAN]

**Two-player championship** [MAN]:

- Players take turns on the menu screens; P1 always goes first.
- Race: split screen, **P1 top half, P2 bottom half**.
- Opponents: the local driver and **Rip** (Shred sits out), so the race is still 4 cars.
- Players may cooperate or compete.
- If only one player has enough points, Captain Braddock asks whether to leave the "loser friend" behind; the dropped player can rejoin later with their last password. [WP]

**Vs. Mode** [MAN] [KOR] [SR]:

- 1 or 2 players; pick any car (only on planets where it is sold); cars come fully upgraded, purchases are free.
- Starts on Chem VI; you may switch to any planet you like (Chem VI to Nho). Inferno only via the cheat code.
- Any enemy except J.B. Slash can be chosen.
- Points only serve as a score between friends.
- VGMaps lists 31 Vs. Mode track rips (relationship to the 36 championship tracks not verified). [VGM]

---

## 2. Planets and tracks

### 2.1 Common track construction (observed from full-track rips) [VGM]

- Every SNES track rip is the same canvas size, **3104 x 952 px** (isometric). Every in-game minimap fits an **8 x 8 tile grid**. This strongly suggests each track is built from square tiles on a fixed 8 x 8 world grid, rendered isometrically (diamond-shaped world). (Observation + inference.)
- The road sits on top of a **raised plateau with vertical cliff walls**; outside the road is a lower ground plane covered in planet-specific props. Falling off the plateau edge is "flying off the track". [VGM] [D9]
- Road edges carry a small rail / bumper strip (planet-styled: red dots, purple bumps, metal spikes, yellow studs).
- Elevation: slopes appear as lighter/darker diagonal bands across the road (hills and dips). Ramps lead to jumps. Some tracks have **gaps in the plateau** (chasms) that must be jumped. [VGM] [WP]
- Track features: start/finish line (checkered), turbo arrows (red chevrons on the road), puddles/hazards, money and armor pickups, mines dropped by cars. [VGM] [MAN] [KOR]
- Alternate routes: some tracks split; the manual's minimaps mark real alternate routes with split arrows, and warns that some apparent alternates do not count your lap ("If you cheat, the race officials won't count your lap"). [MAN]
- Grid orientation (observed): minimap top-left corner = top corner of the isometric diamond; minimap bottom edge = lower-left edge of the diamond. (Observed on several tracks; treat as estimate.)

### 2.2 How to read the track grids below

Grids were machine-extracted from the VGMaps in-game minimap sheet (one character per tile, 8 x 8):

- `#` road tile, `S` start/finish line (only where the extractor caught the zigzag marker), `.` no road.
- A `.` between two road ends on a straight line is a **gap = jump over a chasm** (confirmed by eye on New Mojave 3).
- A tile with 4 road neighbours is a **crossing** (X intersection); 3 neighbours is a **fork/merge** (alternate route). (Inference from topology; the Inferno 1 crossing was confirmed as a flat intersection in the rip.)
- Diagonal segments and chamfered corners on the minimap can show as missing corner tiles. These are extraction artifacts, noted per track.
- Race direction is not visible on the minimap and is listed as unknown.
- "Length" is the count of road tiles, an **estimate** of relative lap length only (no source gives real lengths).

### 2.3 Chem VI (planet 1)

Theme (observed [VGM] + lore [MAN]):

- Lore: science colony; atmosphere of chlorine and methane ("don't forget your gas mask"); hosted the first Rock n' Roll Racing event. [MAN]
- Planet globe colour on the map screen: yellow-green. [VGM]
- Ground: flat mustard / ochre dirt. Props: grey industrial storage tanks/silos with red bands, small flaming torch posts, smoke plumes, dome bunkers, small crates.
- Road: very dark maroon/black asphalt with a faint grid; red-dotted edge rail.
- Cliff walls: rows of grey metal canisters/pillars with red markings.
- Hazards: none on the road surface; "quite simple and don't have any obstacles". [KOR] Hills/slope bands exist (observed on track 1).
- Local driver Viper MacKay (Marauder) "knows how to use his Plasma Rifles". [KOR]

Tracks:

```
Track 1 (len 28)   Track 2 (len 28)   Track 3 (len 23)   Track 4 (len 28)
########           ...#####           ####...            ###.....
#......#           ...#...#           #..#...            #.#.....
#......#           ...#...#           #..#...            #.#.....
#......#           ####...#           #######            #.#.....
#......#           #......#           ...#..#            #.######
#......#           #......#           ...#..#            #......#
#......#           #......#           ...####            #......#
########           ########                              ########
```

- **Track 1**: plain square ring using the full 8 x 8 grid. Start on the bottom edge near the left. Two slope bands on the far straights (observed).
- **Track 2**: square with the top-left 3 x 3 quadrant cut away (step). Start on the left edge, lower half.
- **Track 3**: figure-8: a 4 x 4 loop top-left and a 4 x 4 loop bottom-right joined at one crossing (row 3, col 3). Start at the bottom of the bottom-right loop. Shortest track in the game.
- **Track 4**: "L": narrow 3-wide arm going up the left side, wide block along the bottom. Start on the bottom edge, right half.

### 2.4 Drakonis (planet 2)

Theme:

- Lore: settled after domed cities improved; home of reptile-like creatures; a quiet retirement planet; the race track is kept at 17°F to save energy. [MAN]
- Globe colour: dark blue/black with white-violet patches. [VGM]
- Ground: black with dark violet texture; props are alien plants, tentacled pods, skeletal trees, blue ghost-like shapes. [VGM]
- Road: dark violet with a grid texture; edge rail of bright purple organic bumps.
- Cliff walls: blue-grey ribbed organic walls with small red/cyan lights.
- Hazards: **green slime puddles** (slow you "to a crawl"; fixed positions). First **turbo arrows** (red arrows on the road give a big speed boost). [KOR] [D9]. Many consecutive / back-to-back turns. [D9]
- Local driver Grinder X19 (Air Blade) uses nitros a lot. [KOR] [D9]
- StrategyWiki notes "the only warp in the track" (a single turbo arrow) on one Drakonis track (which one: unknown). [SW-walk]

```
Track 1 (len 28)   Track 2 (len 30)   Track 3 (len 28)   Track 4 (len 27)   Track 5 (len 28)
######..           #######            ########           ..####..           .#######
#....#..           #.....#            #......#           ..#..#..           ##.....#
#....#..           #...###            #......#           ###..#..           #......#
#....###           ###.S..            #......#           #....#..           #......#
#......#           ..#.###            ####...#           #....#..           S......#
#......#           ..#...#            ...#...#           ##S#####           #......#
#......#           ..#...#            ...#...#           .....#.#           #.....##
########           ########           ...#####           .....###           #######.
```

- **Track 1**: square with the top-right corner notched (2 wide x 3 tall). Start bottom edge, left part.
- **Track 2**: two blocks joined by a narrow waist: a top block (rows 0-3) and a lower-right block (rows 3-7), linked by a 1-tile jog where the start line sits. Extraction shows the waist as `###.S..` / `..#.###`; the real path is an S-bend there.
- **Track 3**: square with the bottom-left 3 x 3 cut away. Start on the row-4 horizontal on the left.
- **Track 4**: figure-8: an irregular upper loop plus a small 2 x 2 loop at bottom-right, joined by a crossing at (row 5, col 5). Start on row 5 left.
- **Track 5**: square with chamfered (diagonal) top-left and bottom-right corners. Start on the left edge.

### 2.5 Bogmire (planet 3)

Theme:

- Lore: first planet found with intelligent life (the Saurions: bird-, lizard-, cat- and fish-like beings); birthplace of Rock n' Roll Racing (year 2833). Ragewortt is the Saurion prince. [MAN]
- Globe colour: deep blue with orange-brown continents. [VGM]
- Ground: **deep blue water/swamp**; props are tree stumps and floating logs. [VGM]
- Road: brown dirt/mud with lighter tyre-worn patches; edge rail of grey metal spikes.
- Cliff walls: dark brown wooden/bark texture; small green ferns, wheel-like debris, mine-cart-like props on the walls.
- Hazards: **blue water puddles** (cause slipping / wipe-out), turbo arrows. [KOR] [D9] The muddy planet favours the tracked Battle Trak. [SW-cars]
- First planet with a **two-path** track: the longer route holds extra armor and money. [D9] StrategyWiki notes "a second warp on the outer part of the track" and an "upper path" that is an easier turn but bumpy. [SW-walk]
- Local driver Ragewortt (Battle Trak). [KOR]

```
Track 1 (len 40)   Track 2 (len 35)   Track 3 (len 28)   Track 4 (len 32)   Track 5 (len 26)   Track 6 (len 35)
####.###           ########           ##S###..           ...###..           ###.....           ....####
#..#.#.#           #.#....#           #....#..           ...#.#..           #.#.....           ###.#..#
#..#.#.#           #.#....#           #....###           ...#.#..           #####...           #.#.#..#
#.##.#.#           #.######           ###....#           ...#.#..           ..#.#...           #.#.#..#
#.#..#.#           #......#           ..#....#           ########           ..######           #.#.#..#
#.####.#           ####...#           ..#....#           #..#.#.#           ....#..#           #.######
#......#           ...#...#           ..#...##           #..S.#.#           ....#..#           #...#...
###S####           ...#####           ..#####.           ####.###           ....#S##           ##S##...
```

- **Track 1**: hook/spiral: an outer "U" with an inner "J"; long parallel straights running side by side (the minimap shows a hairpin double-back). Longest Bogmire track. Start bottom edge.
- **Track 2**: has **forks** at (0,2) and (3,7): a candidate for the two-path track. Square-ish loop with an inner connector. Start on the left edge (row 2).
- **Track 3**: blocky loop with a stepped left side and a chamfered bottom-right corner. Start on the top edge.
- **Track 4**: a tall narrow tower (cols 3-5) above a wide bottom block, with two crossings at (4,3) and (4,5). Start on row 6.
- **Track 5**: diagonal chain of three small squares (staircase) with crossings at (2,2) and (4,4). Start bottom-right.
- **Track 6**: "U" with a tall inner loop on the right, crossing at (5,4). Start bottom-left.

### 2.6 New Mojave (planet 4)

Theme:

- Lore: prison planet; 115°F "most of the time". Roadkill Kelly serves 14 consecutive life terms there. [MAN]
- Globe colour: orange-brown. [VGM]
- Ground: orange desert sand with dark craters, rocks, animal skeletons, bones; crater nests with red eggs. [VGM]
- Road: very dark olive-green surface; edge rail of yellow studs.
- Cliff walls: dark green girder/lattice structure.
- Hazards: **black oil/tar puddles** (slip, like Bogmire water), turbo arrows, jumps over gaps. One track has a shortcut path. One track is "the cross". [KOR] [D9]
- Local driver Roadkill Kelly (Battle Trak), "like Ragewortt, only insane". [KOR]

```
Track 1 (len 40)   Track 2 (len 28)   Track 3 (len 37)   Track 4 (len 35)   Track 5 (len 34)   Track 6 (len 28)   Track 7 (len 37)
########           ...#####           ########           ####.###           ###.####           ..####..           ######..
#.#....#           ...#...#           #......#           #..#.#.#           #.#.#..#           ..#..#..           #....#..
###.####           ...#...#           #......S           #..#.#.#           #.#.#.##           ###..###           ####.###
#...#...           .###...#           #.######           #..#.#.#           #.###.#.           #......#           ...#...#
#.#####.           ##.....#           #.#.....           ######.#           #.....#.           #......#           ...#...#
#.#.#.#.           #......#           #.######           ...#...#           #..####.           ###..###           ######.#
#.#.#.#.           #...####           #......#           ...#...#           #..#....           ..#..#..           #..#.#.#
#S#.###.           #S###...           ####.###           ...###S#           ##S#....           ..#S##..           ####.#S#
```

- **Track 1**: complex: small loop top-left, forks at (0,2) and (2,0), crossing at (4,4), two narrow loops in the lower half. Candidate for the shortcut track. Start bottom-left.
- **Track 2**: stepped diagonal: top-right block and lower-left block joined by a staircase. Start bottom-left. (Same layout as Inferno 2 apart from the jump.)
- **Track 3**: serpentine "C/G" with a **jump gap on the bottom edge** between (7,3) and (7,5) (confirmed in the rip: plateau ends, chasm, plateau resumes; a turbo arrow sits before it). Start on the right edge.
- **Track 4**: "Y/U": a loop on the left, a tall arm on the right, crossing at (4,3). Start bottom-right.
- **Track 5**: "U" with a nested inner arm and a chamfered right side. Start bottom.
- **Track 6**: **the cross** (plus sign). Start bottom of the lower arm.
- **Track 7**: two loops (top-left, bottom-right) joined through a crossing at (5,3). Start bottom-right.

### 2.7 Nho (planet 5)

Theme:

- Lore: ice planet, settled for its abundant free ice; exports water to desert planets; "the worst driving conditions"; "this glacier of a planet". [MAN]
- Globe colour: light blue/violet. [VGM]
- Ground: white snow with pine trees, blue ice crystals, ice holes, boulders, small snowmobile-like props. [VGM]
- Road: **blue ice** with a hexagonal/scale texture.
- Cliff walls: black/dark grey with ice crystal clusters along the base and carved faces.
- Hazards: **snow banks** on the road (slow you, like Drakonis slime; even the Havac is slowed). Ice makes the Battle Trak lose its grip advantage. Several tracks have **consecutive jumps**. Tracks become "real mazes". [KOR] [D9]
- Local driver Butcher Icebone (Havac, homing Sundog Beams); advice: hang back until he is out of ammo. [KOR]

```
Track 1 (len 28)   Track 2 (len 40)   Track 3 (len 34)   Track 4 (len 32)   Track 5 (len 35)   Track 6 (len 36)   Track 7 (len 33)
.....###           ###..###           ###..###           ####.###           ###.#.##           .##.##..           ###.##..
.#####.#           #.#..#.#           #.#..#.#           #..#.#.#           #......#           ##...#..           #....#..
.#....##           ########           #.#S##.#           #..###.#           #......#           #....#..           ####.#S#
.#....#.           ..#..#..           .......#           #.....##           #.#S####           #..#####           ...#...#
.#....#.           ..#..#..           #......#           #.....#.           #.#.....           #.##.#.#           ...#...#
##....#.           ####S###           ..####.#           #.....#.           #.###.##           #.#.##.#           ####.###
#.#S###.           #.#..#.#           #.#..#.#           #..####.           #......#           #.#.#..#           #....#..
###.....           ###..###           ###..###           #S##....           ########           #S#.####           ######..
```

- **Track 1**: parallelogram with diagonal runs at top-right and bottom-left (minimap shows true diagonals; missing corner tiles are artifacts). Start bottom-left.
- **Track 2**: four small corner loops linked by a central cross; 4 crossings at (2,2), (2,5), (5,2), (5,5). Longest Nho track.
- **Track 3**: "H": left and right columns linked by a middle bar. The **left column has two gaps with a small island between them** (double jump; rows 2-6). Start on row 2.
- **Track 4**: loop with a nested pocket top-right. Start bottom-left.
- **Track 5**: "E/C" shape with a **small island platform at top-centre between two gaps** (double jump), and another gap on row 5. Start on row 3.
- **Track 6**: complex with stair-stepped diagonals top-left, crossing at (3,5), a gap at the top (jump).
- **Track 7**: "S/5" serpentine with a gap on the top edge (jump). Start right (row 2).

### 2.8 Inferno (planet 6, Warrior only)

Theme:

- Lore: "planet of dread", the bonus planet; J.B. Slash has won the Super Cup every time since Inferno became a racing planet. [MAN]
- Globe colour: red/orange with dark patches. [VGM]
- Ground: **red lava plain** with dark rock spires/totems, flame posts, small bones and dome props. [VGM]
- Road: dark charcoal-grey stone with a hexagonal texture.
- Cliff walls: black with glowing red/orange lava veins and demon-face carvings.
- Hazards: **lava** pools, **reverse turbo arrows** (launch you backwards; the AI often gets stuck on them), normal turbo arrows, hilly terrain after some arrows, one track with an **intersection** where opponents can T-bone you. All opponents drive Havacs. [SW-walk] [D9]
- Local driver J.B. Slash (Havac). [SW-walk]

```
Track 1 (len 41)   Track 2 (len 27)   Track 3 (len 36)   Track 4 (len 37)   Track 5 (len 28)   Track 6 (len 37)   Track 7 (len 35)
#S#.####           ...#####           ..###S##           ###.##S#           ...#####           ########           ###.##..
#.#.#..#           ...#...#           ..#....#           #.#.#..#           ...#...#           #......#           #....#..
#.######           ...#...#           ..#....#           #.###..#           ...#...#           #.####.#           #..#####
#...#...           .###....           ######.#           #...#..#           ####...#           #.#..#.#           #..#.#.#
#.######           ##.....#           #.#..#.#           #####..#           #......#           ..#..#.#           #..#.#.#
..#.#..#           #......#           #.####.#           #......#           #......#           #.#..#.#           #..###..
#.#.#..#           #...####           #......#           #......#           #......#           #.#..#.S           #......#
###.####           #S###...           ####.###           ########           ########           ###..###           ##S#####
```

- **Track 1**: longest track in the game. Crossings at (2,4) and (4,4) (the rip shows a flat X intersection with ramps nearby), a jump gap on the left column (rows 4-6). Start top-left.
- **Track 2**: stepped diagonal (same layout as New Mojave 2) with a **jump gap on the right edge** (rows 2-4).
- **Track 3**: spiral ("@") with a crossing at (3,2) and a **jump gap on the bottom edge** (cols 3-5). Start top.
- **Track 4**: "Y/U" with forks at (2,4) and (4,0). Start top-right.
- **Track 5**: same layout as Chem VI track 2 (square with top-left quadrant cut). Start on the left edge.
- **Track 6**: arch / horseshoe: big outer ring and an inner tall "U", with a **jump gap on the left edge** (rows 3-5). Start on the right edge.
- **Track 7**: complex with a crossing at (2,5) and **jump gaps on the top edge** (cols 2-4) and right edge (rows 4-6). Start bottom-left.

### 2.9 Hazard and surface summary

| Planet | Surface | Hazard puddle | Effect (sourced) |
|---|---|---|---|
| Chem VI | asphalt | none | n/a [KOR] |
| Drakonis | asphalt-like | green slime | big slowdown [KOR]; affects even the Havac [KOR] |
| Bogmire | mud | blue water | slip / wipe-out [KOR]; affects Battle Trak too [KOR] |
| New Mojave | asphalt | black oil/tar | slip [KOR] |
| Nho | ice | snow banks | big slowdown [KOR]; affects Havac [KOR] |
| Inferno | stone | lava | unknown exact effect; reverse arrows push you backwards [SW-walk] [D9] |

Turbo arrows ("warps"): red arrows painted on the road, first seen on Drakonis, give a large speed boost. Larry says "<name> hits the warp". [KOR] [TAR] Reverse arrows exist only on Inferno. [SW-walk]

---

## 3. Characters

### 3.1 Playable drivers

Each driver has +1 in exactly two of the four skills; the six drivers cover all six pairs. [SW-chars] [KOR] [SR]

| Driver | Home planet | Acceleration | Top Speed | Cornering | Jumping | Manual bio notes |
|---|---|---|---|---|---|---|
| Snake Sanders | Terra | +1 | +1 | | | Human from Terra; quick off the line, pedal to the floor. |
| Cyberhawk | Serpentis | +1 | | | +1 | Cyborg (former Boomer Bradshaw); leaps over mines and oil slicks. |
| Ivanzypher | Fleagull | | +1 | | +1 | First from Fleagull; great jumper, good at high speed. |
| Katarina Lyons | Panteros V | | | +1 | +1 | Princess of Panteros V; corners "like she's on rails". |
| Jake Badlands | Xeno Prime | +1 | | +1 | | Ex street-gang leader. |
| Tarquinn | Aurora | | +1 | +1 | | Starship Captain. |
| **Olaf** (secret) | Valhalla | +1 | +1 | +1 | +1 | The Lost Vikings cameo. |

Olaf's skills: StrategyWiki says the select screen shows three but he actually has +1 on all four; Korasoff lists three (Acc, Speed, Cornering). Sega Retro says all four. [SW-chars] [KOR] [SR]

Skill effects (descriptive only, no numbers in any source):

- Acceleration: reach top speed faster; recover from mistakes. [SW-chars]
- Top Speed: higher maximum speed. [SW-chars]
- Cornering: tighter, more reliable turning with less speed loss. [SW-chars]
- Jumping: softer landings; bumpy roads cause less bounce. Overlaps with Shocks upgrades. [SW-chars] [KOR]

**Olaf unlock (SNES)**: on driver select, hold **L + R + Select** and scroll past the end of the list (past Tarquinn) to reach Olaf. Same trick on the Vs. Mode planet screen (at Nho) unlocks Inferno. Also works on GBA. [KOR] [SW-secrets] [SW-chars]

### 3.2 AI opponents

Every race has 4 cars. [WP]

| Opponent | Role | Car |
|---|---|---|
| Rip | Twin, races on every planet; grey car | "Last year's model"; gets newer cars over the game |
| Shred | Twin, races on every planet; brown car | Same as Rip; sits out of 2P races |
| Local driver | One per planet (table in 1.2); car painted **deep purple** | Latest model for that planet |

Sources: [KOR] [SW-walk] [MAN]. Rip and Shred are sons of Mondo the rich tycoon, who bribes officials so they advance with you. [MAN]

Behaviour notes (sourced, qualitative):

- The AI only fires at what is directly in its line of sight; weaving on straights avoids shots. [D9]
- AI often hits slime puddles and turbo arrows; on Inferno it can get stuck accelerating into reverse arrows. [D9]
- AI can be knocked the wrong way on jumps and does not correct well. [D9]
- Opponents upgrade their armor ("Body") when you do. [SW-equip]
- Warrior AI is aggressive at race start; guides recommend a delayed start. [D9] [SW-tips]

### 3.3 Non-racing characters (menus)

| Character | Role | Source |
|---|---|---|
| Larry "Supermouth" Huffman ("Loudmouth Larry") | Race announcer | [MAN] [WP] |
| Fast Eddie | Car dealer ("Fast Eddie's"); also repaints cars | [MAN] [KOR] |
| Gordo the Saurion | Equipment / gift shop ("Saurion's Gift Shop") | [MAN] [KOR] |
| Captain Floyd Braddock | Space Limo chauffeur at Bay 2; handles advancement; gives "Hints by Floyd" | [MAN] |

---

## 4. Vehicles

### 4.1 Cars

All cars start with Level 0 parts (see 4.3) and **1 charge** of each armament. [SW-equip] [MAN]

| Car | Price | Forward weapon | Drop weapon | Boost ("Power charge") | Sold on | Tires upgradable | Shocks upgradable |
|---|---|---|---|---|---|---|---|
| Dirt Devil | $18,000 | VK Plasma Rifle | BF's Slip Sauce (oil) | Locust Jump Jets | Chem VI, Drakonis | yes | yes |
| Marauder | $18,000 | VK Plasma Rifle | BF's Slip Sauce | Locust Jump Jets | Chem VI, Drakonis, Bogmire, New Mojave | yes | yes |
| Air Blade | $70,000 | Rogue Missile | Bear Claw Mine | Lightning Nitro | Chem VI, Drakonis, New Mojave, Nho, Inferno | yes | yes |
| Battle Trak | $110,000 | Rogue Missile | KO Scatter Pack | Lightning Nitro | Bogmire, New Mojave, Nho, Inferno | no (treads) | yes |
| Havac | $130,000 | Sundog Beam | KO Scatter Pack | Lightning Nitro | Nho, Inferno | no (hovers) | no (hovers) |

Sources: prices and armaments [MAN] [SW-cars] [KOR]; availability [KOR]; tire/shock rules [SW-equip] [KOR] [MAN].
Note: the Air Blade availability list from [KOR] skips Bogmire; it is unverified whether that is accurate or a typo.

Handling notes (qualitative only):

- Dirt Devil: slower, better handling than Marauder. [SW-cars] [KOR]
- Marauder: faster, looser handling than Dirt Devil. [SW-cars] [KOR]
- Air Blade: much better than both starters; an unupgraded Air Blade beats a heavily upgraded Marauder. [SW-cars]
- Battle Trak: tracked; excellent grip ("insane handling"); still affected by water puddles; immune to oil slicks; starts to slip with bigger engines; loses its edge on Nho ice. [KOR] [MAN] [D9]
- Havac: hovercraft; ignores terrain and traction (but snow banks and green slime still affect it); immune to oil; fastest late-game car. [KOR] [MAN]
- Buying a new car **loses all upgrades and extra charges**; you cannot sell the old car or parts. [SW-cars] [MAN] [WP]
- Starting money: $20,000, described in the manual as a loan you never repay. [MAN] [SW-walk]
- Selling/refunds: "no refunds and no returns". [MAN]
- Paint: choose the colour on the dealer screen (left side) and press B. [MAN] SNES default colour is red (blue in the beta). [TAR] [SW-beta] Number and list of colours on SNES: not confirmed (one source says 5 on the Genesis original). [SASQ]
- Wrecked cars are replaced free "in only a few seconds" by Fast Eddie (respawn). [MAN]

### 4.2 Armaments (ammo upgrades)

Each purchase adds one charge. Max 7 per armament (1 free + 6 bought). Upgrades add ammo only; they never improve damage. **All charges refill at the end of every lap.** [MAN] [KOR] [SW-equip] [WP]

| Armament | Slot | Price per extra charge | Cars | Behaviour (sourced) |
|---|---|---|---|---|
| VK Plasma Rifle | Forward | $14,000 | Dirt Devil, Marauder | Straight shot ("laser shot"). [MAN] |
| Rogue Missile | Forward | $20,000 | Air Blade, Battle Trak | Most powerful weapon; a couple of hits kill early armor. [SW-cars] |
| Sundog Beam | Forward | $20,000 | Havac | Heat-seeking red spheres; home on the nearest rival, can even go backwards; slow, lower damage. [SW-cars] [KOR] [MAN] |
| BF's Slip Sauce | Drop | $20,000 | Dirt Devil, Marauder | Oil slick; makes cars spin; stays on track (you can hit it next lap). Battle Trak and Havac are immune. [KOR] [MAN] [D9] |
| Bear Claw Mine | Drop | $20,000 | Air Blade | Explodes on contact; stays on track if untouched; jolts the car behind. [KOR] [MAN] |
| KO Scatter Pack | Drop | $24,000 | Battle Trak, Havac | Splits into a small minefield ("three little bombs") behind you; short-lived on track; best drop weapon. [MAN] [KOR] [SW-cars] |
| Locust Jump Jets | Boost | $6,000 | Dirt Devil, Marauder | Makes the car hop; jump over obstacles, missiles, puddles. [SW-cars] [MAN] [D9] |
| Lightning Nitro | Boost | $24,000 | Air Blade, Battle Trak, Havac | Burst of acceleration and top speed. [SW-cars] [KOR] |

Manual header on the price page: "Listed price is per shot". [MAN]

### 4.3 Parts upgrades

Four levels per category. Level 0 is free with the car. [SW-equip] [KOR] [MAN]

| Category | L0 (stock) | L1 | L2 | L3 |
|---|---|---|---|---|
| Engine | Cobra Mark VII | War Hammer $40,000 | Super Charger $70,000 | Atlas Power Boss $110,000 |
| Armor (Body) | Defender | Rhino Skin $24,000 | Saber Tooth $48,000 | Atlas Powerplate $64,000 |
| Shocks | Grasshoppers | Hydrosprings $20,000 | Hydro Twinpacks $40,000 | Atlas Power Lifts $60,000 |
| Tires | Track Masters | Road Warriors $30,000 | Super Mudwhumpers $50,000 | Atlas Power Claws $70,000 |

Effects:

- Engine: acceleration and top speed; more speed lowers handling. [SW-equip] [KOR]
- Armor: the HUD shows armor as coloured spheres. New car = **3 spheres; each armor level adds 1** (so 3, 4, 5, 6). [SW-equip] Manual flavour: Rhino Skin "will double your chances of survival". [MAN]
- Shocks: smoother landings; least important; useless for Jumping drivers. [SW-equip] [KOR]
- Tires: less sliding; matter most for drivers without Cornering. [SW-equip] [KOR]
- Whether shop prices are the same for every car: no source says otherwise; all lists give one price. Prices also appear not to change by planet (unverified).
- Totals (estimate, arithmetic): maxing all four parts costs $244,000 + $132,000 + $120,000 + $150,000 = $646,000 (Havac: no tires/shocks, so $376,000 in parts). Six extra charges per armament: e.g. 6 x $20,000 = $120,000.

### 4.4 Purchase / upgrade flow (Gordo's shop)

- Move the D-pad between equipment icons; the top-right panel shows the **next** item for that slot and its price; A or B buys; EXIT returns. [MAN]
- Each purchase plays a joke line ("we'll give you a free hair cut"). [MAN]

---

## 5. Weapons, damage, pickups

### 5.1 Damage model

- Forward weapons cannot damage your own car; your own mines can if you drive over them later. [MAN]
- Ramming other cars damages both cars; harder hits do more damage. [MAN] [D9]
- Flying off the track damages ("trashes") your car. [MAN]
- Damage meter: armor spheres (SNES: under the lap counter, top area of the screen) turn red when low; the car **smokes** when near death. [SW-equip] [KOR] Genesis manual describes a bar in the lower right that shrinks and turns black. [MAN]
- Destroyed car: explosion, then a fresh car is delivered a few seconds later with full health; the only cost is lost time. [MAN] [WP]
- Destroying a rival with a weapon/mine gives $1,000. [KOR]
- Larry calls out "<name> is about to blow" when a car is near death. [WP] [TAR]
- Numeric damage per weapon, hit points per sphere, and respawn delay: not found (section 10).

### 5.2 Pickups on track

| Pickup | Effect | Source |
|---|---|---|
| Money (gold bar / "cash bonus") | +$1,000 | [MAN] [KOR] |
| Armor (box with a cross) | Repairs armor | [MAN] |
| Mines left by cars | Damage | [MAN] |

- Pickups are at varying spots; "puddles never change places (unlike power-ups)". [KOR]
- Money pickups are gold on SNES/GBA, black-ish on Genesis. [SASQ]
- Counts per track and respawn rules: not found.

### 5.3 Boost and jump use

- Nitro boosts acceleration hard and raises top speed briefly; using it just before a corner helps; avoid it on bumps and climbs (you can fly off). [KOR]
- Jump Jets: hop over a ramp lip, a missile, or a puddle; corner-cutting with them rarely works. [D9]
- Beta nitro: shorter but stronger. [SW-beta]

---

## 6. Driving model

No source gives physics numbers (speeds, acceleration curves, turn rates). Everything below is qualitative.

### 6.1 Controls (SNES) [KOR] [SW-controls]

| Input | Action |
|---|---|
| B | Accelerate (hold) |
| Y | Fire forward weapon |
| A | Drop rear weapon |
| X | Boost (Nitro / Jump Jets) |
| D-pad Left / Right | Steer (relative to the car: "its left, not yours") |
| D-pad Down | Brake ("Who brakes in Rock N' Roll Racing?") |
| L / R | Hard turn (sharper turn); combined with the D-pad = controlled spin-out; turning rate about doubles [SW-tips] |
| Start | Pause; option to quit the race |

Genesis: A forward weapon, B gas, C rear weapon, double-tap B for boost (3-button pad) or X/Y/Z on 6-button; Mode + Left/Right for sharp turns. [MAN] GBA: boosts mapped to B and the shoulder buttons. [SASQ]

### 6.2 Handling behaviour (qualitative)

- Rotation-based steering in an isometric world (cars point in 8 or more directions; exact count unknown).
- Cars slide/drift in corners; low-grip setups (no Cornering, stock tires) need early turn-in so the slide finishes facing the new direction. Skidding too far causes severe slowdown. [SW-tips] [KOR]
- Hitting walls costs more speed than a hard turn. [D9]
- Hard turns cost a little more speed than normal turns. [D9]
- Being bumped from behind by a nitro-boosting car gives you a speed boost (and damages both). [D9]
- Higher engine level means faster speed and less handling (the Battle Trak "starts to slip"). [KOR]
- Track surface affects traction: ice on Nho, mud on Bogmire. [KOR] [SW-cars]

### 6.3 Jumps, hills, falling off

- Hills and dips are frequent; the isometric view is chosen to show slopes. [WP]
- Ramps launch the car; landing impact is reduced by Jumping skill and Shocks. [SW-equip]
- Bad approach angle on a ramp can throw the car off the map; falling off loses more time than anything else. [D9]
- Some tracks have gaps that must be jumped; Nho has back-to-back jumps. [D9] [VGM]
- Respawn location after falling: not documented.

### 6.4 Camera and HUD

- Isometric view; the camera scrolls to keep your car in view. [WP] [MAN] Exact projection angle unknown (the rips look like standard 2:1 isometric; estimate).
- 1P HUD (SNES, per screenshots and guides):
  - **Top-left: minimap** of the track showing coloured dots for all cars, coloured like the real cars. [MAN] [D9]
  - **Top: charges** for forward weapon, rear weapon, and boost (icon + number). [MAN]
  - Lap counter ("LAPS n") with the armor spheres under it. [SW-equip] [MAN]
  - Position number shown above each car's head during the race ("the 4th above their head"). [D9]
- 2P: horizontal split, P1 top, P2 bottom, each half with its own HUD. [MAN]
- Larry announces "Last lap". [MAN] [TAR]

### 6.5 Start sequence

- Cars line up at the checkered line; Larry says "The stage is set, the green flag drops!" or "Let the carnage begin!" [WP] [TAR]
- No start-light or countdown timings found.

---

## 7. Presentation

### 7.1 Announcer: Larry "Supermouth" Huffman

The announcer can be turned on or off in the options. [MAN] Calls combine a driver name clip with a phrase clip (e.g. "Snake" + "scores a first place knock-out"). [TAR] [SW-beta]

Full SNES voice list in sound-test order (fan transcription) [TAR], with trigger where known:

| Clip | Trigger |
|---|---|
| Ouch | Hit (exact trigger unknown) |
| Holy Toledo | Unknown |
| Unleashes hot fury | Many missiles fired at once |
| Looks lost out there | A car far behind |
| Is dominating the race | Strong lead (exact rule unknown) |
| Is headed the wrong way | Car driving backwards |
| Hits the warp | Car drives over a turbo arrow |
| Wow | Unknown |
| Powers up | Uncertain (fan guess: fast clean driving) |
| Finishes second | Results |
| Takes a weak third | Results |
| Is in another time zone | Huge lead (estimate) |
| Name clips: Olaf, Ivan, Hawk, Kat, Snake, Roadkill, Butcher, Slash, Rage, Jake, Grinder, Viper, Rip, Shred, Tarquinn | Prefix for the lines above |
| Launches himself | Ramp / jump |
| Scores a first place knock-out | Race winner |
| Gets hammered | You are destroyed by an enemy |
| Should avoid mines | Destroyed by mines |
| Lights him up | You destroy an enemy |
| Jams into first | Takes the lead |
| Fades into last | Drops to last |
| Spin out | Spin |
| Last lap | Start of lap 4 |
| Is about to blow | Car near destruction |
| The stage is set, the green flag drops | Race start |
| Let the carnage begin | Race start (alternate) |
| Wiped out | Destroyed (exact trigger unknown) |

Also reported: "X is going the wrong way" / "X looks lost out there" after knocking an AI backwards. [D9]
Genesis lacks Holy Toledo, Gets hammered, Lights him up, Wiped out. [TAR]
The 2021 Definitive Edition has re-recorded and new Larry lines (not catalogued). [WP]

### 7.2 Music (titles only, for reference)

SNES (5 songs, uncredited covers, chiptune arrangements by Tim Follin, Geoff Follin, Matthew Cannon) [WP] [SW-songs] [TAR]:

1. Bad to the Bone (George Thorogood)
2. Paranoid (Black Sabbath)
3. Highway Star (Deep Purple)
4. Peter Gunn theme (Henry Mancini)
5. Born to Be Wild (Steppenwolf)

Genesis adds Radar Love (Golden Earring). Definitive Edition adds Breaking the Law, Red Barchetta, Power of the Horde. [WP]
Which song plays on which planet / screen: not documented in sources found. Music plays under the announcer on SNES; Genesis mutes music while Larry speaks. [SASQ]

### 7.3 Sound effects

No catalogue found. Known categories from guides: engine, weapon fire, explosions, mine drops, pickups, nitro. (Section 10.)

### 7.4 Screens in order [MAN]

1. **Title / attract**: SNES plays a gameplay preview during the start menu. [SASQ] Start menu: New Game, Password (Genesis manual also lists Vs. Mode at this level). [MAN]
2. **Players**: One or Two players.
3. **Difficulty**: Rookie / Veteran / Warrior.
4. **Driver select** ("Select Hero"): portrait, name, home planet, two skill bonuses; arrows to scroll. Prompt: "What's your name, kid?" flavour. [MAN]
5. **Car dealer (Fast Eddie's)**: car on a turntable ("the Claw"), stats bars, colour choice on the left, BUY. [MAN]
6. **Main screen** (hub): P1 portrait left, local enemy portrait right with their cars below; centre stats: money, planet + division, "Races run X of N", score, score needed. Bottom: five icons [MAN]:
   - Start Race
   - Gordo the Saurion's Gift Shop (equipment)
   - Bay 2 / Captain Braddock (advance)
   - Fast Eddie's (new car or repaint)
   - F/X (options: Music on/off, Sound on/off, Larry on/off, password display, Exit)
7. **Race**.
8. **Race results**: the top three portraits with trophy icons, points and prize per position. [MAN]
9. **Advancement (Bay 2)**: Braddock portrait with a speech line (e.g. "You ain't earned the right yet, rookie"), score needed vs your score, Exit. [MAN]
10. **Planet transition**: space travel animation. [SW-beta] [KOR]
11. **Password entry**: 12-character grid with CLR and END. [MAN]

---

## 8. Secrets, cheats, bugs

- **Olaf**: L + R + Select at driver select, scroll past Tarquinn. [KOR] [SW-secrets]
- **Inferno in Vs. Mode**: same input on the Vs. planet select at Nho. [SW-secrets] [KOR]
- **2P password trick**: entering one strong password and one weak one lets a maxed car race on easy settings. [WP]
- **Money cap bug**: passwords truncate money above $999,990. [WP]
- **Glitch planets**: invalid generated passwords can reach broken planets after Inferno. [WP]
- Game Genie / Pro Action Replay codes exist (Almar's Guides). [ALM]
- Beta curiosities: "Money Powerup" pseudo-planet (Chem VI with corrupted graphics) via the Olaf/Inferno code at Inferno in Vs. Mode; track graphics sometimes misaligned from collision. [SW-beta]

---

## 9. Version differences

| Feature | SNES (1993) | Genesis / Mega Drive (1994) | GBA (2003) |
|---|---|---|---|
| Developer label | Silicon & Synapse | Blizzard | Blizzard (GameFAQs lists Mass Media as developer) |
| Saving | Password | Password | 6 save slots (EEPROM) |
| Songs | 5 | 6 (+ Radar Love) | Same as SNES |
| Music during Larry | Keeps playing | Mutes | Keeps playing |
| Division A tracks | Repeat Division B tracks | Unique tracks per division | Repeat |
| Controls | Face buttons + L/R hard turn | Double-tap gas for boost, Mode for sharp turn | Boost on B/shoulders |
| Handling feel | Tighter | Slower / looser | Tighter |
| Money pickup colour | Gold | Dark/black | Gold |
| Attract preview | Yes | Yes | No |

Sources: [SASQ] [TAR] [WP] [SR] [GF].

Other versions:

- **Beta (SNES)**: title "Rock & Roll Racing"; difficulties Rookie / Advanced / Expert; car names shifted (Commando = retail Dirt Devil, Dirt Devil = retail Marauder, Marauder = retail Air Blade at $35,000); no divisions; upgrades carried to new cars; Battle Trak only from planet 4; Rookie could finish the game; prizes $10k/$5k/$2k; no winner announcement; passwords broken; Inferno open in Vs. [SW-beta] [TAR]
- **Japanese SNES**: Namcot logo, Japanese subtitles on some shop/advance messages; English voice. [TAR]
- **Genesis manual screenshot** shows "Score needed to advance 1400" on a Chem VI screen (reading of a low-resolution scan; the Genesis threshold may differ from the SNES 1600). [MAN-img]
- **2014 Battle.net**: free emulated release via ZSNES with the licensed songs replaced by MIDI music because the music licence had expired; Wikipedia describes it as a three-track demo. [WP]
- **2021 Blizzard Arcade Collection**: SNES + Genesis emulated, plus a Definitive Edition with 16:9, 4-player split screen, rewind, saves, replays, filters, selectable soundtracks, extra songs, re-recorded Larry. [WP] [SR]
- **3DO version**: announced in 1995, never released. [WP]
- **Genesis romhack** (fan, "v1.6", by Ti): 6 racers, 208 tracks, more planets/cars; 16 paint colours versus 5 in the original. [SASQ]

---

## 10. Unknown / conflicting

Not found in any source (do **not** treat any value as known):

1. Physics numbers: top speed, acceleration, turn rate, drift model, per-car base stats, how much each skill +1 or each upgrade level changes a stat.
2. Damage numbers: damage per weapon, armor per sphere, ram damage formula, fall damage.
3. Respawn delay and respawn location after destruction or a fall.
4. Pickup counts and placement per track, and whether pickups respawn per lap.
5. Exact AI differences between Rookie, Veteran and Warrior, and between Division B and A.
6. Exact Rip / Shred car progression per planet and division.
7. Race order of tracks within a season.
8. Real track lengths (tile counts in section 2 are estimates of relative length only) and the race direction on each track.
9. Elevation profile per track (hills, ramps, jump positions) beyond the jump gaps visible on the minimap; only 7 of 36 full rips were inspected.
10. Which song plays where (title, menus, per race).
11. Ending sequence content.
12. Full SNES paint colour list.
13. Number of car facing directions (sprite rotations).
14. Lava effect on Inferno (damage, slowdown or instant destruction).

Conflicts:

- **Olaf's skills**: 3 skills [KOR] versus all 4 [SW-chars] [SR].
- **Lapping bonus rule**: lap the last car while in first [KOR] versus lap the last car and finish first [SW-walk].
- **Air Blade on Bogmire**: [KOR] availability list omits Bogmire (possibly a typo).
- **Chem VI threshold**: 1600 on SNES [SW-walk] [KOR] versus 1400 visible in a Genesis manual screenshot (low-res reading).
- **Damage HUD**: spheres under the lap counter (SNES guides) versus a shrinking bar in the lower right (Genesis manual).
- **2014 Battle.net release**: Wikipedia calls it a three-track demo; scope not verified elsewhere.
- **Track grids**: corner tiles and some 3-way junctions may be extraction artifacts (see 2.2).

---

## 11. Sources

| Tag | Source |
|---|---|
| [WP] | Wikipedia, Rock n' Roll Racing: https://en.wikipedia.org/wiki/Rock_n%27_Roll_Racing |
| [SW-walk] | StrategyWiki Walkthrough: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Walkthrough |
| [SW-chars] | StrategyWiki Characters: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Characters |
| [SW-cars] | StrategyWiki Cars: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Cars |
| [SW-equip] | StrategyWiki Equipment: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Equipment |
| [SW-controls] | StrategyWiki Controls: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Controls |
| [SW-tips] | StrategyWiki Tips and tricks: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Tips_and_tricks |
| [SW-secrets] | StrategyWiki Secrets: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Secrets |
| [SW-songs] | StrategyWiki Songs: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Songs |
| [SW-beta] | StrategyWiki Beta version: https://strategywiki.org/wiki/Rock_N%27_Roll_Racing/Beta_version |
| [KOR] | Korasoff, SNES FAQ v1.0 (2002), GameFAQs: https://gamefaqs.gamespot.com/snes/588623-rock-n-roll-racing/faqs/17521 |
| [D9] | detached9, Warrior Difficulty Guide v1.6 (2005), GameFAQs: https://gamefaqs.gamespot.com/snes/588623-rock-n-roll-racing/faqs/40619 |
| [MAN] / [MAN-img] | US Genesis instruction manual (scan on Sega Retro): https://segaretro.org/images/5/5e/Rock_N_Roll_Racing_Sega_Genesis_Manual_%28NTSC-US%29.pdf |
| [SR] | Sega Retro: https://segaretro.org/Rock_n%27_Roll_Racing |
| [VGM] | VGMaps SNES atlas (in-game minimap sheet by Tarquinnff3, full track rips by mechaskrom): https://vgmaps.com/Atlas/SuperNES/index.htm , minimap sheet https://vgmaps.com/Atlas/SuperNES/RockN'RollRacing-Tracks(In-GameMaps).png |
| [TAR] | A. Tarantola, Larry comments and music: http://alexandre.tarantola.free.fr/rnrr/RNRR.htm |
| [SASQ] | sasquatchbill, version comparison review (2020): https://sasquatchbilly.wordpress.com/2020/03/02/rock-n-roll-racing-review-all-versions/ |
| [GF] | GameFAQs game pages (SNES / Genesis / GBA release data): https://gamefaqs.gamespot.com/gba/562369-rock-n-roll-racing/faqs |
| [ALM] | Almar's Guides, Game Genie codes: https://almarsguides.com/retro/walkthroughs/snes/games/rocknrollracing/gamegenie/ |

Not reachable during research (bot protection or 403): TCRF, MobyGames, Giant Bomb, speedrun.com, The Sounds Resource, TV Tropes, Nintendo Life, romhacking.net. TCRF in particular may hold unused-content details worth checking by hand.
