# Reference Coverage Map

Coverage of `docs/RESEARCH.md` reference specifications across Flint Racer implementation and test suites.

| Subsection | Status | What is missing | Proving test / e2e |
|---|---|---|---|
| 1.1 Core loop | done | - | e2e/progression.spec.ts |
| 1.2 Planets (in order) | done | - | tests/fidelity.test.ts |
| 1.3 Divisions and seasons | partial | RESEARCH line 53: twins switching car models in Division A and Division A AI difficulty scaling | tests/championship.test.ts |
| 1.4 Points and prize money per race | done | - | tests/fidelity.test.ts |
| 1.5 Failing a division | done | - | tests/championship.test.ts |
| 1.6 Difficulty levels | done | - | tests/championship.test.ts |
| 1.7 Championship end | partial | RESEARCH lines 94-96: space travel animation between planets and ending celebration cutscene | tests/championship.test.ts |
| 1.8 Password system | done | - | tests/championship.test.ts |
| 1.9 Game modes | partial | RESEARCH lines 113-117: two-player championship menu turn-taking with independent bank accounts | e2e/splitscreen.spec.ts |
| 2.1 Common track construction (observed from full-track rips) [VGM] | done | - | tests/trackGrid.test.ts |
| 2.2 How to read the track grids below | done | - | tests/trackGrid.test.ts |
| 2.3 Chem VI (planet 1) | done | - | e2e/trackKit.spec.ts |
| 2.4 Drakonis (planet 2) | done | - | e2e/drakonis.spec.ts |
| 2.5 Bogmire (planet 3) | done | - | e2e/bogmire.spec.ts |
| 2.6 New Mojave (planet 4) | done | - | e2e/newMojave.spec.ts |
| 2.7 Nho (planet 5) | done | - | e2e/nho.spec.ts |
| 2.8 Inferno (planet 6, Warrior only) | done | - | e2e/inferno.spec.ts |
| 2.9 Hazard and surface summary | done | - | tests/hazards.test.ts |
| 3.1 Playable drivers | done | - | tests/fidelity.test.ts |
| 3.2 AI opponents | done | - | tests/fidelity.test.ts |
| 3.3 Non-racing characters (menus) | done | - | e2e/screens.spec.ts |
| 4.1 Cars | done | - | tests/fidelity.test.ts |
| 4.2 Armaments (ammo upgrades) | done | - | tests/fidelity.test.ts |
| 4.3 Parts upgrades | done | - | tests/fidelity.test.ts |
| 4.4 Purchase / upgrade flow (Gordo's shop) | done | - | tests/shopAndSkills.test.ts |
| 5.1 Damage model | done | - | tests/combat.test.ts |
| 5.2 Pickups on track | done | - | tests/fidelity.test.ts |
| 5.3 Boost and jump use | done | - | tests/fidelity.test.ts |
| 6.1 Controls (SNES) [KOR] [SW-controls] | done | - | tests/production.test.ts |
| 6.2 Handling behaviour (qualitative) | done | - | tests/car.test.ts |
| 6.3 Jumps, hills, falling off | done | - | tests/trackGrid.test.ts |
| 6.4 Camera and HUD | done | - | e2e/hud.spec.ts |
| 6.5 Start sequence | done | - | tests/race.test.ts |
| 7.1 Announcer: Larry "Supermouth" Huffman | done | - | tests/audio.test.ts |
| 7.2 Music (titles only, for reference) | partial | RESEARCH lines 622-632: original licensed rock soundtrack replaced by procedural synth audio per copyright rules | tests/audio.test.ts |
| 7.3 Sound effects | done | - | tests/audio.test.ts |
| 7.4 Screens in order [MAN] | done | - | e2e/screens.spec.ts |
