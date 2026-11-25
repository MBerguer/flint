import type { ChampionshipState } from '../sim/championship';

export type ScreenName =
  | 'title'
  | 'players'
  | 'difficulty'
  | 'driverSelect'
  | 'dealer'
  | 'hub'
  | 'shop'
  | 'bay2'
  | 'travel'
  | 'promotion'
  | 'seasonEnd'
  | 'ending'
  | 'password'
  | 'online'
  | 'race';

export interface ScreenManagerCallbacks {
  onStartRace: () => void;
  onOptions: () => void;
  onChampionshipUpdated?: () => void;
  onNewGame?: () => void;
}

export interface ScreenContext {
  champ: ChampionshipState;
  callbacks: ScreenManagerCallbacks;
  setScreen: (screen: ScreenName) => void;
  render: () => void;
}
