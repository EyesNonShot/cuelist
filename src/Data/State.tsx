export enum PlayState {
  Playing = 0,
  Paused = 1,
  Stopped = 2,
}

export interface Region {
  id: number;
  name: string;
  startTime: number;
  endTime: number;
  color?: string;
}

export interface RegionMeta {
  id: number;
  index: number;
  disabled: boolean;
}

export type RegionsMeta = Record<number, RegionMeta>;

export interface CurrentTime {
  seconds: number;
  beats: string;
}
