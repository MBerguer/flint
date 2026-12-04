// src/audio/customVoice.ts - 2-clip SNES-style Larry voice chaining (driver name prefix -> action clip)

const DRIVER_VOICE_ALIASES: ReadonlyArray<[RegExp, string]> = [
  [/^snake\b/i, 'name_snake'],
  [/^kat(?:arina)?\b/i, 'name_kat'],
  [/^jake\b/i, 'name_jake'],
  [/^ivan(?:zypher)?\b/i, 'name_ivan'],
  [/^(?:cyber)?hawk\b/i, 'name_hawk'],
  [/^tarquinn\b/i, 'name_tarquinn'],
  [/^olaf\b/i, 'name_olaf'],
  [/^rip\b/i, 'name_rip'],
  [/^shred\b/i, 'name_shred'],
  [/^viper\b/i, 'name_viper'],
  [/^grinder\b/i, 'name_grinder'],
  [/^rage(?:wortt)?\b/i, 'name_rage'],
  [/^roadkill\b/i, 'name_roadkill'],
  [/^butcher\b/i, 'name_butcher'],
  [/^(?:j\.?b\.?\s*)?slash\b/i, 'name_slash'],
];

const EVENT_RULES: ReadonlyArray<[string, string]> = [
  ['green flag', 'race_start'],
  ['carnage', 'carnage'],
  ['last lap', 'last_lap'],
  ['first place', 'finished'],
  ['knock-out', 'finished'],
  ['second', 'second_place'],
  ['third', 'third_place'],
  ['race is over', 'race_over'],
  ['avoid mines', 'mine_destroyed'],
  ['wiped out', 'wiped_out'],
  ['hammered', 'player_destroyed'],
  ['lights him up', 'rival_destroyed'],
  ['hot fury', 'hot_fury'],
  ['powers up', 'powers_up'],
  ['about to blow', 'about_to_blow'],
  ['wrong way', 'wrong_way'],
  ['jams into first', 'lap_lead'],
  ['fades into last', 'fades_last'],
  ['dominating', 'dominating'],
  ['time zone', 'time_zone'],
  ['looks lost', 'looks_lost'],
  ['spin', 'spin_out'],
  ['launches', 'jump'],
  ['warp', 'nitro_boost'],
];

let voiceEl: HTMLAudioElement | null = null;

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function inferDriverVoiceKey(phrase: string): string | undefined {
  for (const [rx, key] of DRIVER_VOICE_ALIASES) {
    if (rx.test(phrase)) return key;
  }
  return undefined;
}

export function inferVoiceEventKey(phrase: string): string | undefined {
  const p = phrase.toLowerCase();
  for (const [needle, key] of EVENT_RULES) {
    if (p.includes(needle)) return key;
  }
  return undefined;
}

/** Plays `<driver>.mp3` chained seamlessly into `<action>.mp3` when present in the local voice manifest. */
export function playChainedCustomVoice(
  voiceMap: Record<string, string>,
  phrase: string,
  muted: boolean,
  volume = 0.9,
): boolean {
  if (muted || typeof Audio === 'undefined') return false;
  const inferred = inferVoiceEventKey(phrase);
  const actionUrl = voiceMap[slugify(phrase)] ?? (inferred ? voiceMap[inferred] : undefined);
  if (!actionUrl) return false;
  const driverKey = inferDriverVoiceKey(phrase);
  const nameUrl = driverKey ? voiceMap[driverKey] : undefined;
  try {
    if (!voiceEl) voiceEl = new Audio();
    voiceEl.volume = Math.max(0, Math.min(1, volume));
    if (nameUrl) {
      voiceEl.onended = () => {
        if (!voiceEl) return;
        voiceEl.onended = null;
        voiceEl.src = actionUrl;
        voiceEl.currentTime = 0;
        voiceEl.play().catch(() => {});
      };
      voiceEl.src = nameUrl;
    } else {
      voiceEl.onended = null;
      voiceEl.src = actionUrl;
    }
    voiceEl.currentTime = 0;
    voiceEl.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}
