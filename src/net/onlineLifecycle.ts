// src/net/onlineLifecycle.ts - App-level Online Arena session lifecycle (synced start, return to lobby, clean room close)

import { onlineArena } from './arenaRuntime';
import type { ChampionshipState } from '../sim/championship';
import type { ScreenName } from '../ui/screenTypes';

const VALID_PLANETS = new Set<ChampionshipState['planet']>(['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno']);

export interface OnlineLifecycleDeps {
  champ: ChampionshipState;
  startRace: () => void;
  setScreen: (screen: ScreenName) => void;
  stopMenuAudio: () => void;
  hideResults: () => void;
  cancelPodium: () => void;
}

export function bindOnlineSessionLifecycle(deps: OnlineLifecycleDeps): void {
  onlineArena.setSessionCallbacks({
    onStartRace: (planet, raceNumber, carMode) => {
      if (VALID_PLANETS.has(planet as ChampionshipState['planet'])) {
        deps.champ.planet = planet as ChampionshipState['planet'];
      }
      deps.champ.raceNumber = Math.max(1, raceNumber);
      deps.champ.division = 'A';
      onlineArena.lobbyCarMode = carMode;
      deps.startRace();
    },
    onReturnLobby: () => {
      deps.cancelPodium();
      deps.hideResults();
      const nextP = onlineArena.lobbyPlanet as ChampionshipState['planet'];
      if (VALID_PLANETS.has(nextP) && nextP !== deps.champ.planet) {
        deps.champ.planet = nextP;
        deps.setScreen('travel');
      } else {
        deps.setScreen('online');
      }
      deps.stopMenuAudio();
    },
    onRoomClosed: () => {
      deps.cancelPodium();
      deps.hideResults();
      deps.setScreen('online');
      deps.stopMenuAudio();
    },
  });
}

/** Handles clicking Continue / Next on Podium when in an active Online session: returns everyone cleanly to the Lobby (or Travel cutscene on planet change!). */
export function handleOnlinePodiumContinue(deps: Pick<OnlineLifecycleDeps, 'champ' | 'setScreen' | 'stopMenuAudio' | 'hideResults' | 'cancelPodium'>): boolean {
  if (!onlineArena.connected && onlineArena.role === 'idle') return false;
  const prevPlanet = onlineArena.lobbyPlanet;
  deps.cancelPodium();
  deps.hideResults();
  onlineArena.notifyReturnLobby();
  const changedPlanet = onlineArena.lobbyPlanet !== prevPlanet;
  if (changedPlanet && VALID_PLANETS.has(onlineArena.lobbyPlanet as ChampionshipState['planet'])) {
    deps.champ.planet = onlineArena.lobbyPlanet as ChampionshipState['planet'];
    deps.setScreen('travel');
  } else {
    deps.setScreen('online');
  }
  deps.stopMenuAudio();
  return true;
}

/** Handles quitting mid-race when in an active Online session: Host closes room for all, Guest disconnects cleanly. */
export function handleOnlineMidRaceQuit(): void {
  if (onlineArena.role === 'host') onlineArena.closeRoomForAll();
  else if (onlineArena.role !== 'idle') onlineArena.close();
}
