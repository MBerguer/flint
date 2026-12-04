export type SimEventType =
  | 'weapon_fire'
  | 'mine_drop'
  | 'hit'
  | 'explosion'
  | 'pickup_money'
  | 'pickup_armor'
  | 'nitro_boost'
  | 'wrong_way'
  | 'lap_lead'
  | 'last_lap'
  | 'finished'
  | 'player_destroyed'
  | 'rival_destroyed'
  | 'jump'
  | 'about_to_blow'
  | 'race_start'
  | 'spin_out'
  | 'mine_destroyed'
  | 'fades_last'
  | 'dominating'
  | 'time_zone'
  | 'looks_lost'
  | 'hot_fury'
  | 'powers_up'
  | 'wiped_out'
  | 'lapped_bonus';

export interface SimEvent {
  type: SimEventType;
  carIndex?: number;
  driverName?: string;
  sourceIndex?: number;
  targetIndex?: number;
  place?: number;
  variant?: number;
}
