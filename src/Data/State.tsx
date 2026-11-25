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

export interface Marker {
  id: number;
  name: string;
  startTime: number;
  color?: string;
}

export interface NavigationMarker extends Marker {
  kind: "regionStart" | "marker";
}

export interface RegionMeta {
  id: number;
  index: number;
  disabled: boolean;
}

export type RegionsMeta = Record<number, RegionMeta>;

export type RegionsMarkers = Record<number, Marker[]>;

export interface CurrentTime {
  seconds: number;
  beats: string;
}
