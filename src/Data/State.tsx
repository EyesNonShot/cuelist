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

/**
 * The blocks of the setlist. `starts` are the region ids of the songs that begin a block, in setlist order; `names`
 * holds the names the drummer gave them, by region id, so that adding a block in the middle does not shift the names
 * of the others. A block with no name of its own is shown under its number.
 */
export interface Blocks {
  starts: number[];
  names: Record<number, string>;
}

export interface CurrentTime {
  seconds: number;
  beats: string;
}
