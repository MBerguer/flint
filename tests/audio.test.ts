import { describe, expect, it, vi } from 'vitest';
import { mapEventToSfx, mapEventToLarryPhrase, calculateEngineFrequency, calculateGearShiftFrequency } from '../src/audio/soundMap';
import { AudioSystem } from '../src/audio/audioSystem';
import { buildPlaylist, ORIGINAL_TRACK_COUNT, ROYALTY_FREE_TRACKS, type PlaylistTrack } from '../src/audio/customPack';
import { createSpatialTarget, type SpatialAudioContext } from '../src/audio/spatialMix';
import type { SimEvent } from '../src/sim/events';

describe('audio sound mapping', () => {
  it('maps all simulation combat and race events to sound effects', () => {
    expect(mapEventToSfx({ type: 'weapon_fire' })).toBe('sfx_laser');
    expect(mapEventToSfx({ type: 'mine_drop' })).toBe('sfx_mine_drop');
    expect(mapEventToSfx({ type: 'hit' })).toBe('sfx_hit');
    expect(mapEventToSfx({ type: 'explosion' })).toBe('sfx_explosion');
    expect(mapEventToSfx({ type: 'player_destroyed' })).toBe('sfx_explosion');
    expect(mapEventToSfx({ type: 'rival_destroyed' })).toBe('sfx_explosion');
    expect(mapEventToSfx({ type: 'pickup_money' })).toBe('sfx_pickup_money');
    expect(mapEventToSfx({ type: 'pickup_armor' })).toBe('sfx_pickup_armor');
    expect(mapEventToSfx({ type: 'nitro_boost' })).toBe('sfx_nitro');
    expect(mapEventToSfx({ type: 'jump' })).toBe('sfx_jump');
    expect(mapEventToSfx({ type: 'finished' })).toBe('sfx_finish');
  });

  it('maps events to Larry Huffman commentator phrases per RESEARCH 7.1', () => {
    expect(mapEventToLarryPhrase({ type: 'lap_lead', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake jams into first!',
    );
    expect(mapEventToLarryPhrase({ type: 'last_lap' })).toBe('Last lap!');
    expect(mapEventToLarryPhrase({ type: 'player_destroyed', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake gets hammered!',
    );
    expect(mapEventToLarryPhrase({ type: 'rival_destroyed', carIndex: 1, driverName: 'Rip' })).toBe(
      'Rip lights him up!',
    );
    expect(mapEventToLarryPhrase({ type: 'about_to_blow', carIndex: 2, driverName: 'Shred' })).toBe(
      'Shred is about to blow!',
    );
    expect(mapEventToLarryPhrase({ type: 'wrong_way', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake is headed the wrong way!',
    );
    expect(mapEventToLarryPhrase({ type: 'jump', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake launches himself!',
    );
    expect(mapEventToLarryPhrase({ type: 'nitro_boost', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake hits the warp!',
    );
    expect(mapEventToLarryPhrase({ type: 'finished', carIndex: 0, driverName: 'Snake', place: 1 })).toBe(
      'Snake scores a first place knock-out!',
    );
    expect(mapEventToLarryPhrase({ type: 'finished', carIndex: 1, driverName: 'Rip', place: 2 })).toBe(
      'Rip finishes second!',
    );
    expect(mapEventToLarryPhrase({ type: 'finished', carIndex: 2, driverName: 'Shred', place: 3 })).toBe(
      'Shred takes a weak third!',
    );
    expect(mapEventToLarryPhrase({ type: 'mine_destroyed', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake should avoid mines!',
    );
    expect(mapEventToLarryPhrase({ type: 'fades_last', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake fades into last!',
    );
    expect(mapEventToLarryPhrase({ type: 'dominating', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake is dominating the race!',
    );
    expect(mapEventToLarryPhrase({ type: 'time_zone', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake is in another time zone!',
    );
    expect(mapEventToLarryPhrase({ type: 'looks_lost', carIndex: 1, driverName: 'Rip' })).toBe(
      'Rip looks lost out there!',
    );
    expect(mapEventToLarryPhrase({ type: 'hot_fury', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake unleashes hot fury!',
    );
    expect(mapEventToLarryPhrase({ type: 'powers_up', carIndex: 0, driverName: 'Snake' })).toBe(
      'Snake powers up!',
    );
    expect(mapEventToLarryPhrase({ type: 'spin_out', carIndex: 1, driverName: 'Rip' })).toBe(
      'Rip spins out!',
    );
    expect(mapEventToLarryPhrase({ type: 'wiped_out', carIndex: 2, driverName: 'Shred' })).toBe(
      'Shred wiped out!',
    );
  });

  it('calculates engine frequency dynamically from car speed', () => {
    const idleFreq = calculateEngineFrequency(0, 38);
    expect(idleFreq).toBeCloseTo(55, 1);

    const midFreq = calculateEngineFrequency(19, 38);
    expect(midFreq).toBeGreaterThan(150);
    expect(midFreq).toBeLessThan(165);

    const maxFreq = calculateEngineFrequency(38, 38);
    expect(maxFreq).toBeCloseTo(260, 1);
  });
});

describe('audio system options & muting', () => {
  it('initializes with all audio channels enabled and permits independent muting', () => {
    const audio = new AudioSystem();
    expect(audio.options.music).toBe(true);
    expect(audio.options.sfx).toBe(true);
    expect(audio.options.announcer).toBe(true);

    // Mute music
    audio.setMusic(false);
    expect(audio.options.music).toBe(false);
    expect(audio.options.sfx).toBe(true);
    expect(audio.options.announcer).toBe(true);

    // Mute sfx
    audio.setSfx(false);
    expect(audio.options.music).toBe(false);
    expect(audio.options.sfx).toBe(false);
    expect(audio.options.announcer).toBe(true);

    // Mute announcer
    audio.setAnnouncer(false);
    expect(audio.options.music).toBe(false);
    expect(audio.options.sfx).toBe(false);
    expect(audio.options.announcer).toBe(false);

    // Re-enable all
    audio.setMusic(true);
    audio.setSfx(true);
    audio.setAnnouncer(true);
    expect(audio.options.music).toBe(true);
    expect(audio.options.sfx).toBe(true);
    expect(audio.options.announcer).toBe(true);
  });

  it('silent mode mutes every channel but keeps the player options', () => {
    const audio = new AudioSystem();
    const sfxMute = vi.spyOn(audio.sfx, 'setMuted');
    const announcerMute = vi.spyOn(audio.announcer, 'setMuted');
    audio.setSilent(true);
    expect(sfxMute).toHaveBeenLastCalledWith(true);
    expect(announcerMute).toHaveBeenLastCalledWith(true);
    expect(audio.options.sfx).toBe(true);
    expect(audio.options.announcer).toBe(true);

    // turning a channel on in the options does not unmute it while silent
    audio.setAnnouncer(true);
    expect(announcerMute).toHaveBeenLastCalledWith(true);

    audio.setSilent(false);
    expect(announcerMute).toHaveBeenLastCalledWith(false);
  });

  it('processes events and delegates to sfx and announcer', () => {
    const audio = new AudioSystem();
    const playSpy = vi.spyOn(audio.sfx, 'play');
    const speakSpy = vi.spyOn(audio.announcer, 'speak');

    const events: SimEvent[] = [
      { type: 'weapon_fire', carIndex: 0 },
      { type: 'lap_lead', carIndex: 0, driverName: 'Snake' },
      { type: 'pickup_money', carIndex: 0 },
    ];

    audio.handleEvents(events);

    expect(playSpy).toHaveBeenCalledWith('sfx_laser');
    expect(playSpy).toHaveBeenCalledWith('sfx_pickup_money');
    expect(speakSpy).toHaveBeenCalledWith('Snake jams into first!', false);
  });

  it('uses Web Audio ArenaVoiceEngine and does not rely on window.speechSynthesis', () => {
    const audio = new AudioSystem();
    const voiceSpy = vi.spyOn(audio.announcer.voice, 'speakPhrase');
    audio.announcer.speak('Snake jams into first!', true);
    expect(voiceSpy).toHaveBeenCalledWith('Snake jams into first!');
  });

  it('supports gear-shift RPM curve, race/menu track switching, and drift/ram SFX', () => {
    const idle = calculateGearShiftFrequency(0, 38);
    const gear1High = calculateGearShiftFrequency(9, 38);
    const gear2Low = calculateGearShiftFrequency(10.5, 38);
    const topGear = calculateGearShiftFrequency(38, 38);
    expect(idle).toBe(55);
    expect(gear1High).toBeGreaterThan(gear2Low); // upshift drops RPM
    expect(topGear).toBeGreaterThan(220);

    const audio = new AudioSystem();
    expect(audio.music.getTrack()).toBe('race');
    audio.setMusicTrack('menu');
    expect(audio.music.getTrack()).toBe('menu');
    audio.setMusicTrack('race');
    expect(audio.music.getTrack()).toBe('race');

    expect(() => audio.sfx.play('sfx_drift')).not.toThrow();
    expect(() => audio.sfx.play('sfx_ram')).not.toThrow();
  });

  it('enforces ORIGINAL_TRACK_COUNT threshold, fixed signature opener, and shuffled tail', () => {
    expect(ORIGINAL_TRACK_COUNT).toBe(5);
    expect(ROYALTY_FREE_TRACKS.length).toBeGreaterThanOrEqual(ORIGINAL_TRACK_COUNT);

    // Deterministic RNG helper to test shuffling repeatability vs variation
    let seed = 1;
    const rngA = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // 1) 0 custom tracks -> only CC0 royalty-free, index 0 always fixed punchy opener
    const defaultList = buildPlaylist([], ROYALTY_FREE_TRACKS, rngA);
    expect(defaultList).toHaveLength(ROYALTY_FREE_TRACKS.length);
    expect(defaultList[0]).toEqual(ROYALTY_FREE_TRACKS[0]);
    expect(defaultList.every((t) => t.source === 'royalty-free')).toBe(true);

    // 2) < ORIGINAL_TRACK_COUNT custom tracks -> padded with CC0 up to ORIGINAL_TRACK_COUNT, fixed opener
    const twoCustom: PlaylistTrack[] = [
      { title: 'ASSPERA - PARTIENDO CABEZAS', url: 'blob:1', source: 'custom' },
      { title: 'ASSPERA - GAMBETA', url: 'blob:2', source: 'custom' },
    ];
    const padded = buildPlaylist(twoCustom, ROYALTY_FREE_TRACKS, rngA);
    expect(padded).toHaveLength(ORIGINAL_TRACK_COUNT);
    expect(padded[0]).toEqual(twoCustom[0]);
    expect(padded.filter((t) => t.source === 'custom')).toHaveLength(2);
    expect(padded.filter((t) => t.source === 'royalty-free')).toHaveLength(ORIGINAL_TRACK_COUNT - 2);

    // 3) >= ORIGINAL_TRACK_COUNT custom tracks (e.g. 8) -> 100% custom (zero CC0), loops over all, fixed opener
    const fullCustom: PlaylistTrack[] = Array.from({ length: 8 }, (_, i) => ({
      title: `ASSPERA TRACK ${i + 1}`,
      url: `blob:${i + 1}`,
      source: 'custom' as const,
    }));
    const customOnlyA = buildPlaylist(fullCustom, ROYALTY_FREE_TRACKS, () => 0.1);
    const customOnlyB = buildPlaylist(fullCustom, ROYALTY_FREE_TRACKS, () => 0.9);
    expect(customOnlyA).toHaveLength(8);
    expect(customOnlyA.every((t) => t.source === 'custom')).toBe(true);
    expect(customOnlyA[0]).toEqual(fullCustom[0]);
    expect(customOnlyB[0]).toEqual(fullCustom[0]);
    expect(customOnlyA.slice(1).map((t) => t.title)).not.toEqual(customOnlyB.slice(1).map((t) => t.title));

    // 4) Anti-repeat history: recently played tracks are pushed to the back of the shuffled deck
    const recentUrls = [fullCustom[1]!.url, fullCustom[2]!.url, fullCustom[3]!.url];
    const antiRepeat = buildPlaylist(fullCustom, ROYALTY_FREE_TRACKS, rngA, recentUrls);
    expect(antiRepeat[0]).toEqual(fullCustom[0]);
    const tailUrls = antiRepeat.slice(antiRepeat.length - 3).map((t) => t.url);
    expect(new Set(tailUrls)).toEqual(new Set(recentUrls));
  });

  it('auto-disconnects spatial SFX nodes after TTL so long races never leak Web Audio nodes', () => {
    vi.useFakeTimers();
    const gainDisconnect = vi.fn();
    const panDisconnect = vi.fn();
    const fakeCtx: SpatialAudioContext = {
      currentTime: 0,
      createGain: () => ({ gain: { setValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: gainDisconnect }) as never,
      createStereoPanner: () => ({ pan: { setValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: panDisconnect }) as never,
    };
    const dest = {} as AudioNode;

    createSpatialTarget(fakeCtx, dest, { pan: 0.6, attenuation: 0.7, dx: 10, dy: 5 }, 500);
    expect(gainDisconnect).not.toHaveBeenCalled();
    vi.advanceTimersByTime(600);
    expect(panDisconnect).toHaveBeenCalledTimes(1);
    expect(gainDisconnect).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
