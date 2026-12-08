import { createMemo } from "solid-js";
import { t } from "../i18n";
import { useReaper } from "./Context";
import { regionAt } from "./regionAt";
import {
  type Blocks,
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

/** A block of the programme: the song that opens it, its number, and the name the drummer gave it. */
export interface SetlistBlock {
  regionId: number;
  index: number;
  /** Empty when the block was never renamed: it is shown under its number then. */
  name: string;
}

/** One line of the setlist: a song, the block it opens, and the block it ends. */
export interface SetlistRow {
  region: RegionWithMeta;
  opens?: SetlistBlock;
  ends?: SetlistBlock;
}

/** What to call a block on screen: the given name, or "Блок 2" for one that was never renamed. */
export function blockTitle(block: SetlistBlock): string {
  const name = block.name.trim();
  return name !== "" ? name : `${t("blockDefaultName")} ${block.index}`;
}

/**
 * Lays the setlist out with its blocks: a header on the song that opens a block, and a mark on the last song of
 * each one. `played` is what is actually shown — the editor shows every song, the stage list only the ones played,
 * and a block always stands over the song that opens it.
 */
function buildRows(
  all: RegionWithMeta[],
  played: Set<number>,
  blocks: Blocks,
): SetlistRow[] {
  const starts = new Set(blocks.starts);
  const rows: SetlistRow[] = [];

  let number = 0;

  for (const region of all) {
    const begins = starts.has(region.id);
    if (begins) {
      number += 1;
    }

    const opens = begins
      ? {
          regionId: region.id,
          index: number,
          name: blocks.names[region.id] ?? "",
        }
      : undefined;

    if (!played.has(region.id)) {
      continue;
    }

    rows.push({ region, opens });
  }

  // The last song of a block is marked in the list as well, so the break is visible before it arrives.
  let current: SetlistBlock | undefined;
  rows.forEach((row, index) => {
    if (row.opens != null) {
      current = row.opens;
    }

    const next = rows[index + 1];
    if (current != null && (next == null || next.opens != null)) {
      row.ends = current;
    }
  });

  return rows;
}

/** The setlist as the drummer sees it, blocks and all. */
export function useSetlist() {
  const all = useSortedRegions();
  const playable = useFilteredSortedRegions();
  const {
    data: { blocks },
  } = useReaper();

  return createMemo(() =>
    buildRows(all(), new Set(playable().map((region) => region.id)), blocks()),
  );
}

/** The same list with every song in the project, skipped ones included: this is what the editor shows. */
export function useEditorSetlist() {
  const all = useSortedRegions();
  const {
    data: { blocks },
  } = useReaper();

  return createMemo(() =>
    buildRows(all(), new Set(all().map((region) => region.id)), blocks()),
  );
}

/** The block the current song belongs to, and whether it is the last song of it — the drummer's cue to talk. */
export function useCurrentBlock() {
  const rows = useSetlist();
  const current = useCurrentRegion();

  return createMemo(() => {
    const list = rows();
    const at = list.findIndex((row) => row.region.id === current()?.id);
    if (at < 0) {
      return undefined;
    }

    let block: SetlistBlock | undefined;
    for (let index = 0; index <= at; index += 1) {
      if (list[index].opens != null) {
        block = list[index].opens;
      }
    }

    return block == null ? undefined : { block, last: list[at].ends != null };
  });
}

/**
 * What the programme lasts: the songs added up, with no pauses between them — the app plays whole regions back to
 * back, so anything else would be a guess. Counted over the songs that are played, not over the songs in the project.
 */
export function useTiming() {
  const rows = useSetlist();

  return createMemo(() => {
    const blocks = new Map<number, { seconds: number; songs: number }>();
    let total = 0;
    let open: number | undefined;

    for (const row of rows()) {
      // The length of the region itself: the same thing REAPER stops at while playing.
      const length = Math.max(0, row.region.endTime - row.region.startTime);
      total += length;

      if (row.opens != null) {
        open = row.opens.regionId;
      }
      if (open != null) {
        const block = blocks.get(open) ?? { seconds: 0, songs: 0 };
        blocks.set(open, {
          seconds: block.seconds + length,
          songs: block.songs + 1,
        });
      }
    }

    return { total, blocks, songs: rows().length };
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
