# Flint Racer

A faithful modern browser remake of the 1993 SNES classic *Rock n' Roll Racing*, combining authentic isometric racing physics, weapon combat, retro synthesized audio, dynamic commentator calls, and pixel-art menus with a 2025 WebGL presentation.

---

## Features

- **Pure, Deterministic Simulation:** Fixed 60 Hz physics engine (`src/sim`) with elevation, slopes, jumping chasms, cornering drift dynamics, and seeded RNG.
- **Authentic 2:1 Isometric Camera:** 45-degree azimuth with classic SNES elevation (`atan(0.5)`), velocity lookahead, and smooth tracking.
- **All 36 Tracks Across 6 Planets:** Chem VI, Drakonis, Bogmire, New Mojave, NHO, and Inferno, faithfully encoded and closed with planetary color palettes, bespoke cliff walls, road studs, lighting, and ambient hazes.
- **Authentic Combat & Weapons:** Forward-firing plasma and missiles, rear-deployed spiked mines and iridescent oil slicks, billowing soot smoke on damage, expanding multi-tier fireball explosions, and Larry Huffman commentator voice synthesis.
- **5 Distinct 3D Vehicles:** Dirt Devil (buggy), Marauder (pickup), Air Blade (wedge supercar), Battle Trak (tank tread bruiser), and Havac (futuristic hovercraft), with interactive showroom mode (`?showroom=1`).
- **Complete 16-bit UI Suite:** Title screen, Player mode (1P / 2P split-screen), Difficulty select, 7 driver portraits with unique stat bonuses, Fast Eddie's Dealer, authentic 5-icon Championship Hub, Gordo's Speed City, Bay 2 Ammo/Armor, Space Travel Warp, and podium results with trophies.
- **Persistence & Options:** Sound/music volume, high/low graphics quality settings, and championship progression saved safely to `localStorage`.
- **Full Gamepad & Keyboard Support:** Standard Gamepad API mapping alongside 1P and 2P keyboard bindings.

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node 22+)
- npm

### Installation
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Verification Suite
Run the full test and verification pipeline (line guard checks, TypeScript checks, Vitest unit tests, Vite production build, and Playwright E2E smoke tests):
```bash
npm run verify
```

### Production Preview
```bash
npm run build
npm run preview
```

---

## Controls

### Keyboard

| Action | Player 1 (Single / 1P) | Player 2 (2P Split-Screen) |
|---|---|---|
| **Steer Left / Right** | `ArrowLeft` / `ArrowRight` | `A` / `D` |
| **Accelerate** | `ArrowUp` | `W` |
| **Brake / Reverse** | `ArrowDown` | `S` |
| **Fire Primary Weapon** | `/` (`Slash`) | `F` |
| **Drop Mine / Oil** | `.` (`Period`) | `G` |
| **Nitro Boost** | `Right Shift` | `Left Shift` |
| **Hard Turn (Tight Cornering)** | `Q` | `E` |

### Gamepad (Xbox / PlayStation / Standard Controller)

| Control | Action |
|---|---|
| **Left Stick / D-Pad** | Steer & Throttle |
| **Button A / Cross** | Accelerate |
| **Button X / Square** | Fire Primary Weapon |
| **Button B / Circle** | Drop Mine / Hazard |
| **Button Y / Triangle** | Nitro Boost |
| **Bumper (LB / RB) / Triggers** | Hard Turn |

---

## Championship & Screen Flow

1. **Title Screen:** Press Enter / Space / Gamepad Start to enter.
2. **Players:** Select 1 Player or 2 Players (Split-Screen).
3. **Skill Level:** Select Rookie, Veteran, or Warrior.
4. **Hero Selection:** Choose from 7 drivers (Snake Sanders, Tarquinn, Jake Badlands, Katarina Lyons, Ivanzypher, Cyberhawk, or Olaf).
5. **Vehicle Dealer:** Purchase an entry vehicle from Fast Eddie.
6. **Championship Hub:** Authentic 5-icon dashboard:
   - **RACE:** Launch into the next planet track.
   - **SHOP:** Upgrade engines, tires, suspension, armor, and weapons at Gordo's.
   - **BAY 2:** Restock nitro, forward charges, and drop charges.
   - **DEALER:** Trade up to higher-tier vehicles at Fast Eddie's.
   - **F/X:** Toggle audio levels (SFX, Music, Voice) and Graphics Quality (HIGH / LOW).
7. **Race & Combat:** 4 cars compete over 4 laps with real-time weapons, armor damage, respawning, and lap timing.
8. **Results & Trophies:** Podium screen awarding prize money, points, and trophies.
9. **Planet Travel:** Cinematic warp screen traveling to the next planet when qualifying points are reached.

---

## Quality & Performance

- **High Quality (`HIGH`):** Native device pixel ratio with post-processing UnrealBloomPass for emissive studs, lamps, and weapon fire.
- **Low Quality (`LOW`):** Fixed 1.0x pixel ratio with bloom pass disabled for high frame rates on low-power devices.
- **Measured Benchmark:** Exceeds 60 fps at 1080p (measured at ~86–119 fps average on GPU with 10-second continuous race profiling).

---

## License

Created for the Flint Racer project. Original code and procedural assets only.
