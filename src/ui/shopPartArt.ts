// src/ui/shopPartArt.ts - Progressive 16-bit SNES-style SVG artwork per upgrade level (Lv 0 -> Lv 3) & armament

import type { CarModelType } from '../render/carMesh';

/** Progressive Engine artwork: Cobra Mark VII (Lv0) -> War Hammer (Lv1) -> Super Charger (Lv2) -> Atlas Power Boss (Lv3). */
export function getEngineSvg(level: number): string {
  if (level <= 0) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="14" y="16" width="36" height="22" rx="3" fill="#64748b" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="20" y="10" width="24" height="8" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
      <rect x="8" y="22" width="6" height="10" fill="#475569" stroke="#0f172a" stroke-width="2"/>
      <rect x="50" y="22" width="6" height="10" fill="#475569" stroke="#0f172a" stroke-width="2"/>
      <line x1="22" y1="22" x2="42" y2="22" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="22" y1="29" x2="42" y2="29" stroke="#cbd5e1" stroke-width="2"/>
    </svg>`;
  }
  if (level === 1) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="12" y="16" width="40" height="24" rx="3" fill="#7f1d1d" stroke="#0f172a" stroke-width="2.5"/>
      <rect x="18" y="8" width="28" height="10" rx="2" fill="#ef4444" stroke="#0f172a" stroke-width="2"/>
      <rect x="22" y="11" width="20" height="4" fill="#fca5a5"/>
      <path d="M6 20 L12 20 L12 36 L6 34 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <path d="M58 20 L52 20 L52 36 L58 34 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <circle cx="24" cy="28" r="4" fill="#fbbf24" stroke="#0f172a" stroke-width="1.5"/>
      <circle cx="40" cy="28" r="4" fill="#fbbf24" stroke="#0f172a" stroke-width="1.5"/>
    </svg>`;
  }
  if (level === 2) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="12" y="18" width="40" height="22" rx="3" fill="#92400e" stroke="#0f172a" stroke-width="2.5"/>
      <path d="M18 18 L22 5 L42 5 L46 18 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
      <rect x="24" y="8" width="16" height="4" fill="#f97316"/>
      <circle cx="14" cy="28" r="8" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
      <circle cx="14" cy="28" r="3" fill="#fef08a"/>
      <circle cx="50" cy="28" r="8" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
      <circle cx="50" cy="28" r="3" fill="#fef08a"/>
      <rect x="24" y="23" width="16" height="10" rx="2" fill="#fbbf24" stroke="#0f172a" stroke-width="1.5"/>
    </svg>`;
  }
  return `<svg width="64" height="48" viewBox="0 0 64 48">
    <ellipse cx="32" cy="26" rx="28" ry="18" fill="rgba(56,189,248,0.22)"/>
    <rect x="10" y="16" width="44" height="24" rx="4" fill="#1e3a8a" stroke="#facc15" stroke-width="2.5"/>
    <path d="M16 16 L22 4 L42 4 L48 16 Z" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
    <rect x="24" y="7" width="16" height="5" fill="#38bdf8"/>
    <circle cx="20" cy="28" r="6" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
    <circle cx="44" cy="28" r="6" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
    <path d="M28 28 L32 20 L36 28 L32 36 Z" fill="#fef08a"/>
  </svg>`;
}

/** Progressive Armor artwork: Defender (Lv0) -> Rhino Skin (Lv1) -> Saber Tooth (Lv2) -> Atlas Powerplate (Lv3). */
export function getArmorSvg(level: number): string {
  if (level <= 0) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <path d="M32 6 L52 14 L48 34 L32 42 L16 34 L12 14 Z" fill="#64748b" stroke="#0f172a" stroke-width="2.5"/>
      <path d="M32 10 L46 16 L43 31 L32 37 L21 31 L18 16 Z" fill="#94a3b8"/>
    </svg>`;
  }
  if (level === 1) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <path d="M32 5 L54 13 L50 35 L32 43 L14 35 L10 13 Z" fill="#b45309" stroke="#0f172a" stroke-width="2.5"/>
      <path d="M32 10 L48 16 L45 32 L32 38 L19 32 L16 16 Z" fill="#d97706"/>
      <circle cx="22" cy="18" r="2" fill="#fef3c7"/><circle cx="42" cy="18" r="2" fill="#fef3c7"/>
      <circle cx="24" cy="30" r="2" fill="#fef3c7"/><circle cx="40" cy="30" r="2" fill="#fef3c7"/>
    </svg>`;
  }
  if (level === 2) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <path d="M32 4 L56 12 L52 36 L32 44 L12 36 L8 12 Z" fill="#991b1b" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M18 18 L32 28 L46 18 L42 33 L32 38 L22 33 Z" fill="#facc15" stroke="#0f172a" stroke-width="1.5"/>
      <path d="M10 14 L4 10 L10 20 Z M54 14 L60 10 L54 20 Z" fill="#e2e8f0"/>
    </svg>`;
  }
  return `<svg width="64" height="48" viewBox="0 0 64 48">
    <ellipse cx="32" cy="24" rx="26" ry="20" fill="rgba(56,189,248,0.22)"/>
    <path d="M32 4 L56 12 L51 36 L32 44 L13 36 L8 12 Z" fill="#0284c7" stroke="#facc15" stroke-width="2.5"/>
    <path d="M32 10 L48 16 L44 32 L32 38 L20 32 L16 16 Z" fill="#38bdf8"/>
    <path d="M32 14 L38 24 L32 34 L26 24 Z" fill="#fef08a" stroke="#fff" stroke-width="1.5"/>
  </svg>`;
}

/** Progressive Shocks artwork: Grasshoppers (Lv0) -> Hydrosprings (Lv1) -> Hydro Twinpacks (Lv2) -> Atlas Power Lifts (Lv3). */
export function getShocksSvg(level: number): string {
  if (level <= 0) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="24" y="6" width="16" height="6" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
      <rect x="24" y="36" width="16" height="6" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
      <path d="M24 14 L40 18 L24 22 L40 26 L24 30 L40 34" fill="none" stroke="#cbd5e1" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (level === 1) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="22" y="5" width="20" height="7" rx="2" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
      <rect x="28" y="12" width="8" height="24" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
      <rect x="22" y="36" width="20" height="7" rx="2" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
      <path d="M20 15 L44 19 L20 23 L44 27 L20 31 L44 35" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (level === 2) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <rect x="12" y="5" width="40" height="6" rx="2" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
      <rect x="12" y="37" width="40" height="6" rx="2" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
      <path d="M16 14 L28 18 L16 22 L28 26 L16 30 L28 34" fill="none" stroke="#ef4444" stroke-width="3.5"/>
      <path d="M36 14 L48 18 L36 22 L48 26 L36 30 L48 34" fill="none" stroke="#ef4444" stroke-width="3.5"/>
    </svg>`;
  }
  return `<svg width="64" height="48" viewBox="0 0 64 48">
    <rect x="10" y="5" width="44" height="7" rx="2" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
    <rect x="10" y="36" width="44" height="7" rx="2" fill="#facc15" stroke="#0f172a" stroke-width="2"/>
    <rect x="16" y="12" width="10" height="24" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
    <rect x="38" y="12" width="10" height="24" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>
    <path d="M26 16 L38 20 L26 24 L38 28 L26 32" fill="none" stroke="#fef08a" stroke-width="3"/>
  </svg>`;
}

/** Progressive Tires artwork: Track Masters (Lv0) -> Road Warriors (Lv1) -> Super Mudwhumpers (Lv2) -> Atlas Power Claws (Lv3). */
export function getTiresSvg(level: number): string {
  if (level <= 0) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <circle cx="32" cy="24" r="18" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>
      <circle cx="32" cy="24" r="9" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
      <circle cx="32" cy="24" r="3" fill="#334155"/>
    </svg>`;
  }
  if (level === 1) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <circle cx="32" cy="24" r="19" fill="#0f172a" stroke="#64748b" stroke-width="3" stroke-dasharray="5 3"/>
      <circle cx="32" cy="24" r="10" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <circle cx="32" cy="24" r="4" fill="#ef4444"/>
    </svg>`;
  }
  if (level === 2) {
    return `<svg width="64" height="48" viewBox="0 0 64 48">
      <circle cx="32" cy="24" r="20" fill="#111827" stroke="#f59e0b" stroke-width="4" stroke-dasharray="6 3"/>
      <circle cx="32" cy="24" r="10" fill="#fbbf24" stroke="#0f172a" stroke-width="2"/>
      <path d="M32 15 L35 24 L32 33 L29 24 Z M23 24 L32 21 L41 24 L32 27 Z" fill="#0f172a"/>
    </svg>`;
  }
  return `<svg width="64" height="48" viewBox="0 0 64 48">
    <circle cx="32" cy="24" r="20" fill="#020617" stroke="#38bdf8" stroke-width="4" stroke-dasharray="5 2.5"/>
    <circle cx="32" cy="24" r="11" fill="#facc15" stroke="#fff" stroke-width="2"/>
    <circle cx="32" cy="24" r="5" fill="#38bdf8"/>
  </svg>`;
}

/** Crisp 16-bit armament artwork matching the active car's 3 exact SNES slots. */
export function getArmamentSvg(slot: 'forward' | 'drop' | 'boost', model: CarModelType): string {
  if (slot === 'forward') {
    if (model === 'havac') {
      return `<svg width="56" height="36" viewBox="0 0 56 36"><rect x="4" y="10" width="20" height="16" rx="2" fill="#facc15" stroke="#000" stroke-width="2"/><rect x="24" y="13" width="28" height="10" fill="#f43f5e" stroke="#000" stroke-width="1.5"/><rect x="25" y="16" width="26" height="4" fill="#fef08a"/></svg>`;
    }
    if (model === 'airBlade' || model === 'battleTrak') {
      return `<svg width="56" height="36" viewBox="0 0 56 36"><path d="M6 18 L14 10 L38 10 L50 18 L38 26 L14 26 Z" fill="#e2e8f0" stroke="#000" stroke-width="2"/><path d="M38 10 L50 18 L38 26 Z" fill="#ef4444" stroke="#000" stroke-width="1.5"/><path d="M2 13 L10 18 L2 23 Z" fill="#f97316"/></svg>`;
    }
    return `<svg width="56" height="36" viewBox="0 0 56 36"><rect x="4" y="10" width="32" height="13" rx="2" fill="#e2e8f0" stroke="#000" stroke-width="2"/><rect x="36" y="13" width="12" height="7" fill="#cbd5e1" stroke="#000" stroke-width="2"/><circle cx="51" cy="16.5" r="3.5" fill="#38bdf8"/><rect x="10" y="23" width="9" height="9" fill="#64748b" stroke="#000" stroke-width="2"/></svg>`;
  }
  if (slot === 'drop') {
    if (model === 'battleTrak' || model === 'havac') {
      return `<svg width="56" height="36" viewBox="0 0 56 36"><circle cx="15" cy="24" r="7" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="15" cy="24" r="2.5" fill="#ef4444"/><circle cx="28" cy="12" r="7" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="28" cy="12" r="2.5" fill="#facc15"/><circle cx="41" cy="24" r="7" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="41" cy="24" r="2.5" fill="#ef4444"/></svg>`;
    }
    if (model === 'airBlade') {
      return `<svg width="56" height="36" viewBox="0 0 56 36"><rect x="10" y="8" width="36" height="22" rx="4" fill="#cbd5e1" stroke="#000" stroke-width="2"/><rect x="17" y="13" width="22" height="12" fill="#334155" stroke="#000" stroke-width="2"/><circle cx="28" cy="19" r="3.8" fill="#ef4444"/></svg>`;
    }
    // Jet-black oil puddle with white SNES glare (zero purple!)
    return `<svg width="56" height="36" viewBox="0 0 56 36"><ellipse cx="28" cy="20" rx="20" ry="10" fill="#060709" stroke="#cbd5e1" stroke-width="2"/><path d="M18 17 Q24 13 30 16" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/><path d="M32 23 Q37 22 40 20" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  if (model === 'dirtDevil' || model === 'marauder') {
    return `<svg width="56" height="36" viewBox="0 0 56 36"><path d="M18 4 L38 4 L38 9 L31 9 L31 24 L38 29 L18 29 L25 24 L25 9 L18 9 Z" fill="#e2e8f0" stroke="#000" stroke-width="2"/><path d="M22 33 L28 22 L34 33" fill="#f97316"/><path d="M25 32 L28 25 L31 32" fill="#fde047"/></svg>`;
  }
  return `<svg width="56" height="36" viewBox="0 0 56 36"><rect x="19" y="5" width="18" height="19" rx="4" fill="#38bdf8" stroke="#000" stroke-width="2"/><rect x="23" y="2" width="10" height="5" fill="#e2e8f0" stroke="#000" stroke-width="1.5"/><path d="M21 24 L28 34 L35 24 Z" fill="#f97316"/><path d="M24 24 L28 31 L32 24 Z" fill="#fef08a"/></svg>`;
}
