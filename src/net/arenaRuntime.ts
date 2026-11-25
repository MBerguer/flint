// src/net/arenaRuntime.ts - Persistent app-level WebRTC Arena session & race input multiplexer

import { OnlineArenaPeer } from './onlineLobby';
import { NO_INPUT, type InputState } from '../sim/types';
import { autopilotInput, type AiOptions } from '../sim/ai';
import type { CarState } from '../sim/car';
import type { TrackGeometry } from '../sim/track';
import type { RacePhase } from '../sim/race';
import type { KeyboardInput } from '../core/input';

/** Single persistent OnlineArenaPeer instance owned at app scope so launching a race never drops P2P connections. */
export const onlineArena = new OnlineArenaPeer();

/** Builds the per-car InputState[] for a tick, multiplexing local input, live WebRTC peers, split-screen P2 & AI. */
export function gatherRaceInputs(
  cars: CarState[],
  track: TrackGeometry,
  phase: RacePhase,
  tick: number,
  input: KeyboardInput,
  isSplit: boolean,
  autopilotEnabled: boolean,
  aiOpts: AiOptions,
): InputState[] {
  const localInput = input.read(0) ?? NO_INPUT;
  if (phase === 'race' && onlineArena.connected) onlineArena.sendLocalInput(tick, localInput);
  const localSlot = onlineArena.connected ? onlineArena.localPlayerIndex : 0;
  const inputs: InputState[] = [];
  for (let i = 0; i < cars.length; i++) {
    if (phase === 'countdown') inputs.push(NO_INPUT);
    else if (i === localSlot && !autopilotEnabled && !onlineArena.isSpectator()) inputs.push(localInput);
    else if (onlineArena.connected && onlineArena.getRemoteInput(i)) inputs.push(onlineArena.getRemoteInput(i)!);
    else if (i === 1 && isSplit && !autopilotEnabled) inputs.push(input.read(1) ?? NO_INPUT);
    else inputs.push(autopilotInput(cars[i]!, track, cars, i, aiOpts));
  }
  return inputs;
}
