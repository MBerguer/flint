# Reference Coverage Map

Coverage of `docs/RESEARCH.md` reference specifications across Flint Racer implementation and test suites.

| Subsection | Status | What is missing | Proving test / e2e |
|---|---|---|---|
| 1.1 Core loop | done | - | tests/championship.test.ts > initializes championship with authentic starting numbers per RESEARCH 1 |
| 1.2 Planets (in order) | done | - | tests/fidelity.test.ts > 1.2 Planets and season progression match docs/RESEARCH.md lines 27-35 & 82-87 |
| 1.3 Divisions and seasons | partial | RESEARCH line 53: twins switching car models in Division A and Division A AI difficulty scaling | tests/championship.test.ts > handles division promotion and planet travel correctly |
| 1.4 Points and prize money per race | done | - | tests/fidelity.test.ts > 1.4 Points and prize money match docs/RESEARCH.md lines 56-72 |
| 1.5 Failing a division | done | - | tests/championship.test.ts > replays the same division from zero points when failing to meet points threshold |
| 1.6 Difficulty levels | done | - | tests/championship.test.ts > respects difficulty limits and flags game completion |
| 1.7 Championship end | partial | RESEARCH lines 94-96: space travel animation between planets and ending celebration cutscene | tests/championship.test.ts > respects difficulty limits and flags game completion |
| 1.8 Password system | done | - | tests/championship.test.ts > encodes and decodes 12-character passwords with integrity checks |
| 1.9 Game modes | partial | RESEARCH lines 113-117: two-player championship menu turn-taking with independent bank accounts | e2e/splitscreen.spec.ts > renders two-player vertical split-screen with dual cameras, divider, and HUDs |
| 2.1 Common track construction (observed from full-track rips) [VGM] | done | - | tests/trackGrid.test.ts > closes a plain 8x8 ring and walks 28 tiles |
| 2.2 How to read the track grids below | done | - | tests/trackGrid.test.ts > gives Chem VI track 1 the two slope bands and closes on the new heights |
| 2.3 Chem VI (planet 1) | done | - | e2e/refChem6.spec.ts > captures three Chem VI reference situations matching the SNES benchmark |
| 2.4 Drakonis (planet 2) | done | - | e2e/drakonis.spec.ts > loads the drakonis track with alien look, slime puddles, and turbo arrows |
| 2.5 Bogmire (planet 3) | done | - | e2e/bogmire.spec.ts > loads the bogmire swamp track with mud road, water puddles, and battle trak |
| 2.6 New Mojave (planet 4) | done | - | e2e/newMojave.spec.ts > loads the new mojave desert track with olive road, oil puddles, and battle trak |
| 2.7 Nho (planet 5) | done | - | e2e/nho.spec.ts > loads the nho ice track with glacial blue road, snow banks, and havac |
| 2.8 Inferno (planet 6, Warrior only) | done | - | e2e/inferno.spec.ts > loads the inferno volcanic track with red lava plain, lava pools, reverse arrows, and havacs |
| 2.9 Hazard and surface summary | done | - | tests/hazards.test.ts > slows down a car driving through a green slime puddle |
| 3.1 Playable drivers | done | - | tests/fidelity.test.ts > 3.1 Playable drivers match docs/RESEARCH.md lines 365-374 |
| 3.2 AI opponents | done | - | tests/fidelity.test.ts > 3.2 AI opponents & 1.2 local bosses match docs/RESEARCH.md lines 27-35 & 390-395 |
| 3.3 Non-racing characters (menus) | partial | RESEARCH lines 411-413: Captain Floyd hints and Fast Eddie car repainting | e2e/screens.spec.ts > walks through every screen and captures pixel-faithful shots per RESEARCH 7.4 |
| 4.1 Cars | done | - | tests/fidelity.test.ts > 4.1 Cars and availability match docs/RESEARCH.md lines 423-442 |
| 4.2 Armaments (ammo upgrades) | done | - | tests/combat.test.ts > all charges refill at every lap: empties all three charges, crosses the line, and finds them full again; tests/fidelity.test.ts > 4.2 Armaments and prices match docs/RESEARCH.md lines 451-460 |
| 4.3 Parts upgrades | done | - | tests/fidelity.test.ts > 4.3 Equipment parts upgrades match docs/RESEARCH.md lines 468-478 |
| 4.4 Purchase / upgrade flow (Gordo's shop) | done | - | tests/shopAndSkills.test.ts > getShopCatalogItems presents authentic items and prices from docs/RESEARCH.md |
| 5.1 Damage model | partial | RESEARCH lines 496-497: ramming other cars damages both cars and falling off track damages car | tests/combat.test.ts > damages target car on projectile hit and emits about_to_blow when armor <= 100 |
| 5.2 Pickups on track | done | - | tests/combat.test.ts > destroys car when armor drops to zero, triggering explosion event and kill award |
| 5.3 Boost and jump use | partial | RESEARCH lines 504-515: nitro boost acceleration impulse and jump jets vertical hop over cars/mines/puddles | tests/hazards.test.ts > boosts car velocity and emits nitro_boost when driving over turbo arrow |
| 6.1 Controls (SNES) [KOR] [SW-controls] | done | - | tests/production.test.ts > reads standard gamepad input mappings for racing and combat |
| 6.2 Handling behaviour (qualitative) | done | - | tests/car.test.ts > a hard steer at high speed produces sideways velocity that then decays |
| 6.3 Jumps, hills, falling off | done | - | tests/trackGrid.test.ts > turns a height change between consecutive tiles into a slope |
| 6.4 Camera and HUD | done | - | e2e/hud.spec.ts > the minimap canvas exists, draws the track grid and saves the hud shot |
| 6.5 Start sequence | partial | RESEARCH lines 574-575: start announcer phrases "The stage is set, the green flag drops!" and "Let the carnage begin!" | tests/race.test.ts > ignores the inputs during the three second countdown and starts the race afterwards |
| 7.1 Announcer: Larry "Supermouth" Huffman | done | - | tests/audio.test.ts > maps events to Larry Huffman commentator phrases per RESEARCH 7.1 |
| 7.2 Music (titles only, for reference) | partial | RESEARCH lines 622-632: original licensed rock soundtrack replaced by procedural synth audio per copyright rules | tests/audio.test.ts > maps all simulation combat and race events to sound effects |
| 7.3 Sound effects | done | - | tests/audio.test.ts > maps all simulation combat and race events to sound effects |
| 7.4 Screens in order [MAN] | done | - | e2e/screens.spec.ts > walks through every screen and captures pixel-faithful shots per RESEARCH 7.4 |
