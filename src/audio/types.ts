export type { SimEventType, SimEvent } from '../sim/events';

export type SfxId =
  | 'sfx_engine'
  | 'sfx_laser'
  | 'sfx_mine_drop'
  | 'sfx_hit'
  | 'sfx_explosion'
  | 'sfx_pickup_money'
  | 'sfx_pickup_armor'
  | 'sfx_nitro'
  | 'sfx_jump'
  | 'sfx_drift'
  | 'sfx_ram'
  | 'sfx_finish';

export interface AudioOptions {
  music: boolean;
  sfx: boolean;
  announcer: boolean;
  volume: number;
}
