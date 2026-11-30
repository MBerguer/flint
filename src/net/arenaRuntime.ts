// src/net/arenaRuntime.ts - Persistent app-level WebRTC Arena session & deterministic lockstep input multiplexer

import { OnlineArenaPeer } from './onlineLobby';
import { LockstepBuffer } from './lockstep';
import { NO_INPUT, type InputState } from '../sim/types';
import { autopilotInput, type AiOptions } from '../sim/ai';
import type { CarState } from '../sim/car';
import type { TrackGeometry } from '../sim/track';
import type { RacePhase } from '../sim/race';
import type { KeyboardInput } from '../core/input';

/** Single persistent OnlineArenaPeer instance owned at app scope so launching a race never drops P2P connections. */
export const onlineArena = new OnlineArenaPeer();

/** Deterministic tick-indexed lockstep buffer shared across the active online race session. */
export const arenaLockstep = new LockstepBuffer(3);

/** Builds the per-car InputState[] for a tick, multiplexing local input, lockstep WebRTC peers, split-screen P2 & AI. */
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
  const localSlot = onlineArena.connected ? onlineArena.localPlayerIndex : 0;

  if (phase === 'race' && onlineArena.connected) {
    if (!onlineArena.isSpectator()) {
      const scheduled = arenaLockstep.scheduleLocalInput(tick, localSlot, localInput);
      onlineArena.sendLocalInput(scheduled.targetTick, scheduled.input);
    }
    for (let i = 0; i < cars.length; i++) {
      if (i === localSlot) continue;
      const remote = onlineArena.getRemoteInput(i);
      if (remote) arenaLockstep.receiveInput(tick, i, remote);
    }
    return arenaLockstep.consumeTickInputs(tick, cars.length, (slot) =>
      autopilotInput(cars[slot]!, track, cars, slot, aiOpts),
    );
  }

  const inputs: InputState[] = [];
  for (let i = 0; i < cars.length; i++) {
    if (phase === 'countdown') inputs.push(NO_INPUT);
    else if (i === localSlot && !autopilotEnabled && !onlineArena.isSpectator()) inputs.push(localInput);
    else if (i === 1 && isSplit && !autopilotEnabled) inputs.push(input.read(1) ?? NO_INPUT);
    else inputs.push(autopilotInput(cars[i]!, track, cars, i, aiOpts));
  }
  return inputs;
}
