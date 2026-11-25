import { createMemo } from "solid-js";
import { useReaper } from "./Context";
import { regionAt } from "./regionAt";
import {
  PlayState,
  type Region,
  type RegionMeta,
  type RegionsMeta,
} from "./State";

export interface RegionWithMeta extends Region {
  meta?: RegionMeta;
}

function filterRegions(regions: RegionWithMeta[]): RegionWithMeta[] {
  return regions.filter((r) => !(r.meta?.disabled ?? false));
}

function prepareRegions(
  regions: Region[],
  meta: RegionsMeta,
): RegionWithMeta[] {
  const result = regions.map((r) => ({ ...r, meta: meta[r.id] }));
  result.sort(
    (a, b) => (a.meta?.index ?? 10000 + a.id) - (b.meta?.index ?? 10000 + b.id),
  );

  return result;
}

/** Every song in the project, in setlist order, skipped ones included: the editor needs those too. */
export function useSortedRegions() {
  const {
    data: { regions, regionMeta },
  } = useReaper();
  return createMemo(() => prepareRegions(regions(), regionMeta()));
}

/** Only the songs that are played, in setlist order: this is the list the drummer sees. */
export function useFilteredSortedRegions() {
  const sortedRegions = useSortedRegions();

  return createMemo(() => filterRegions(sortedRegions()));
}

export function useCurrentRegion() {
  const {
    data: { currentTime, regions },
  } = useReaper();

  return createMemo(() => regionAt(regions(), currentTime().seconds));
}

/** Seconds left in the current song, or undefined when the transport is stopped outside a song. */
export function useRemainingTime() {
  const region = useCurrentRegion();
  const {
    data: { currentTime, playState },
  } = useReaper();

  return createMemo<number | undefined>(() => {
    const current = region();
    if (current == null || playState() === PlayState.Stopped) {
      return undefined;
    }

    const left = current.endTime - currentTime().seconds;
    return Number.isFinite(left) ? Math.max(0, left) : undefined;
  });
}

/**
 * The song before and after the current one. With the cursor outside every song the next one is the first of the
 * setlist, so the drummer can always get back into the programme.
 */
export function usePreviousSong() {
  const current = useCurrentRegion();
  const songs = useFilteredSortedRegions();

  return createMemo(() => {
    const list = songs();
    const index = list.findIndex((song) => song.id === current()?.id);

    return index > 0 ? list[index - 1] : undefined;
  });
}

export function useNextSong() {
  const current = useCurrentRegion();
  const songs = useFilteredSortedRegions();

  return createMemo(() => {
    const list = songs();
    const index = list.findIndex((song) => song.id === current()?.id);

    return index < list.length - 1 ? list[index + 1] : undefined;
  });
}

const COLOR_CACHE: Record<string, "text-white" | "text-black"> = {};

function calculateTextColor(color: string): "text-white" | "text-black" {
  const squareDist =
    color
      .match(/^#(..)(..)(..)$/)
      ?.slice(1)
      ?.map((c) => Number.parseInt(c, 16) ** 2)
      ?.reduce((acc, c) => acc + c, 0) ?? 0;

  if (squareDist > (255 * 255 * 3) / 2) {
    return "text-black";
  }

  return "text-white";
}

export function textColor(color?: string): "text-white" | "text-black" {
  if (color == null) {
    return "text-white";
  }

  if (COLOR_CACHE[color] != null) {
    return COLOR_CACHE[color];
  }

  const result = calculateTextColor(color);
  COLOR_CACHE[color] = result;
  return result;
}
