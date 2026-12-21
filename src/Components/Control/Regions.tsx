import {
  createEffect,
  createMemo,
  createSelector,
  createSignal,
  For,
  on,
  Show,
} from "solid-js";
import { useReaper } from "../../Data/Context";
import {
  blockTitle,
  type RegionWithMeta,
  type SetlistBlock,
  type SetlistRow,
  useCurrentRegion,
  useEditorSetlist,
  useFilteredSortedRegions,
  useSetlist,
  useSortedRegions,
  useTiming,
} from "../../Data/Selectors";
import {
  type CurrentTime,
  PlayState,
  type Region,
  type RegionsMeta,
} from "../../Data/State";
import {
  formatDuration,
  formatTime,
  progressPercent,
  splitMatches,
} from "../../format";
import { songsCount, t } from "../../i18n";
import { Icons } from "../UI/Icons";
import { SearchInput } from "../UI/SearchInput";
import { Toggle } from "../UI/Toggle";

import "./Regions.css";

/** A song matches the search box by name, or by its number, with or without the leading `#`. */
function matches(region: RegionWithMeta, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    return true;
  }

  return (
    region.name.toLowerCase().includes(needle) ||
    String(region.id) === needle.replace(/^#/, "")
  );
}

/** The song name with the searched part marked, without putting any of it through innerHTML. */
function SongName(p: { name: string; query: string }) {
  return (
    <For each={splitMatches(p.name, p.query)}>
      {(part) =>
        part.hit ? (
          <mark class="rounded bg-yellow-500 px-0.5 text-black">
            {part.text}
          </mark>
        ) : (
          part.text
        )
      }
    </For>
  );
}

function SongProgress(p: { region: Region; currentTime: CurrentTime }) {
  const elapsed = () => Math.max(0, p.currentTime.seconds - p.region.startTime);

  return (
    <div class="absolute top-0 right-0 bottom-0 flex items-center px-1 opacity-90">
      <p class="rounded-lg bg-neutral-900/40 p-1 font-mono text-gray-300 text-xs">
        {formatTime(elapsed())} /{" "}
        {formatTime(p.region.endTime - p.region.startTime)}
      </p>
    </div>
  );
}

function playStateClass(playState: PlayState): string {
  switch (playState) {
    case PlayState.Playing:
      return "playing";
    case PlayState.Paused:
      return "paused";
    case PlayState.Stopped:
      return "stopped";
  }
}

/**
 * A block of the programme, as a line across the list. It is decoration on purpose: the drummer reads it, and it
 * does nothing when tapped — moving the cursor is what the songs are for.
 *
 * The editor shows the same line, with the name field in place of the title: the name then sits above the block it
 * names, exactly where the header stands on stage. Under the song it read as part of the song.
 */
function BlockHeader(p: {
  block: SetlistBlock;
  rename?: (name: string) => void;
}) {
  const timing = useTiming();
  const length = () => timing().blocks.get(p.block.regionId)?.seconds;

  return (
    <div
      data-block-header={p.block.regionId}
      class="mt-3 mb-0.5 flex items-center gap-2"
    >
      <span class="h-px grow bg-gray-600" />
      <Show
        when={p.rename}
        fallback={
          <span
            class="shrink-0 font-semibold text-gray-300 text-xs tracking-wide"
            title={`${t("blockStart")}: ${blockTitle(p.block)}`}
          >
            {blockTitle(p.block)}
          </span>
        }
      >
        {(rename) => (
          <input
            type="text"
            data-block-name={p.block.regionId}
            aria-label={t("blockStart")}
            title={`${t("blockStart")}: ${blockTitle(p.block)}`}
            class="shrink-0 rounded-md border border-gray-600 bg-gray-700 px-2 py-0.5 text-center font-semibold text-gray-100 text-xs placeholder-gray-500"
            placeholder={`${t("blockDefaultName")} ${p.block.index}`}
            value={p.block.name}
            onChange={(event) => rename()(event.currentTarget.value)}
          />
        )}
      </Show>
      <Show when={length()}>
        {(seconds) => (
          <span class="shrink-0 font-normal text-gray-500 text-xs">
            {formatDuration(seconds())}
          </span>
        )}
      </Show>
      <span class="h-px grow bg-gray-600" />
    </div>
  );
}

/** The setlist as it is played: tap a song to jump to it, the current one fills up as it plays. */
function RegionList(p: { rows: SetlistRow[]; query: string }) {
  const {
    actions: { moveToRegion },
    data: { playState, currentTime },
  } = useReaper();

  const currentRegion = useCurrentRegion();

  const isCurrent = createSelector(
    currentRegion,
    (region: Region, current?: Region) => current?.id === region.id,
  );

  let list: HTMLDivElement | undefined;
  let lastRegionId: number | undefined;

  /*
   * Keep the current song in view when playback moves on to it — but not on the first report from REAPER. The setlist
   * opens at the top; jumping to whatever song the transport happens to be sitting in would lose the drummer's place
   * before the show has even started, which is what ALEX saw when opening the app on a phone.
   */
  createEffect(
    on(
      () => currentRegion()?.id,
      (id) => {
        if (id == null) return;
        const previous = lastRegionId;
        lastRegionId = id;
        if (previous === undefined) return;
        list
          ?.querySelector(`[data-region-id="${id}"]`)
          ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      },
    ),
  );

  return (
    <div class="flex flex-col" ref={list}>
      <For each={p.rows}>
        {(row) => (
          <>
            <Show when={row.opens}>
              {(block) => <BlockHeader block={block()} />}
            </Show>

            <button
              type="button"
              data-region-id={row.region.id}
              class={`btn-region relative my-1 flex h-12 grow overflow-clip px-3 ${
                isCurrent(row.region) &&
                `selected ${playStateClass(playState())}`
              }`}
              style={
                row.region.color != null
                  ? { "background-color": row.region.color }
                  : {}
              }
              onClick={() => moveToRegion(row.region)}
            >
              {isCurrent(row.region) && (
                <div
                  class="absolute top-0 right-0 bottom-0 left-0 bg-black opacity-40"
                  style={{
                    width: `${progressPercent(
                      row.region.startTime,
                      row.region.endTime,
                      currentTime().seconds,
                    )}%`,
                  }}
                />
              )}

              {isCurrent(row.region) && (
                <SongProgress region={row.region} currentTime={currentTime()} />
              )}
              <div class="absolute top-0 bottom-0 left-0.5 flex items-center justify-center opacity-90">
                <div class="rounded-lg bg-neutral-900/40 p-1 font-normal text-base text-gray-200">
                  {row.region.id}.{" "}
                  <SongName name={row.region.name} query={p.query} />
                </div>
              </div>

              {/* While the song is the current one the header says the same thing, so the row keeps it quiet then. */}
              <Show when={row.ends}>
                {(block) => (
                  <span
                    data-block-end={block().regionId}
                    class="absolute top-0 right-0 bottom-0 flex items-center px-3 text-gray-300 text-xs opacity-80"
                    classList={{ hidden: isCurrent(row.region) }}
                  >
                    {t("endOfBlock")}
                  </span>
                )}
              </Show>
            </button>
          </>
        )}
      </For>
    </div>
  );
}

function toMeta(regions: RegionWithMeta[]): RegionsMeta {
  const meta: RegionsMeta = {};
  regions.forEach((region, index) => {
    meta[region.id] = {
      id: region.id,
      index,
      disabled: region.meta?.disabled ?? false,
    };
  });
  return meta;
}

/**
 * Songs that are played stay on top, the skipped ones go below them, each group in its own order.
 *
 * The sort is not decoration: `Object.values` of a map keyed by region id hands the entries back in ascending id
 * order, whatever order they were put in. Without sorting by index, switching one song off renumbered the whole
 * programme by id and the songs the drummer had not touched changed places.
 */
function withSkippedLast(meta: RegionsMeta): RegionsMeta {
  const entries = Object.values(meta).sort((a, b) => a.index - b.index);
  const enabled = entries.filter((entry) => !entry.disabled);
  const skipped = entries.filter((entry) => entry.disabled);

  const result: RegionsMeta = {};
  [...enabled, ...skipped].forEach((entry, index) => {
    result[entry.id] = { id: entry.id, index, disabled: entry.disabled };
  });
  return result;
}

/** Moves one song up or down in the full list, so a search filter cannot lose the order of the others. */
function reorder(
  regions: RegionWithMeta[],
  id: number,
  delta: number,
): RegionsMeta {
  const list = [...regions];
  const from = list.findIndex((region) => region.id === id);
  const to = from + delta;

  if (from < 0 || to < 0 || to >= list.length) {
    return toMeta(regions);
  }

  const moved = list[from];
  list[from] = list[to];
  list[to] = moved;

  return toMeta(list);
}

/** Includes or skips the given songs, always rewriting the metadata from the full list. */
function setEnabled(
  regions: RegionWithMeta[],
  ids: number[],
  enabled: boolean,
): RegionsMeta {
  const meta = toMeta(regions);
  for (const id of ids) {
    if (meta[id] != null) {
      meta[id] = { ...meta[id], disabled: !enabled };
    }
  }

  return withSkippedLast(meta);
}

/**
 * Puts the setlist back in the order the project came in, switching every song on or off in one go.
 *
 * This is what "reset all" means to the drummer: start over. Leaving the old arrangement in place meant the next
 * programme began from whatever order happened to be there, which is not a clean start and not what the button says.
 */
function resetOrder(regions: RegionWithMeta[], disabled: boolean): RegionsMeta {
  const ordered = [...regions].sort((a, b) => a.startTime - b.startTime);
  const meta: RegionsMeta = {};

  ordered.forEach((region, index) => {
    meta[region.id] = { id: region.id, index, disabled };
  });

  return meta;
}

/** Puts every song back in the programme, in the order the setlist already has. */
function includeAll(regions: RegionWithMeta[]): RegionsMeta {
  return setEnabled(
    regions,
    regions.map((region) => region.id),
    true,
  );
}

/**
 * Adds a song to the programme at the end of it, which is how a programme is built: you tap the songs in the order
 * you want to play them. Before, a song that was switched back on kept the place it happened to have in the list, so
 * the rows seemed to jump around while the drummer was choosing.
 */
function appendToProgramme(regions: RegionWithMeta[], id: number): RegionsMeta {
  const target = regions.find((region) => region.id === id);
  if (target == null) {
    return toMeta(regions);
  }

  const rest = regions.filter((region) => region.id !== id);
  const lastPlayed = rest.findLastIndex((region) => !region.meta?.disabled);
  const ordered = [
    ...rest.slice(0, lastPlayed + 1),
    target,
    ...rest.slice(lastPlayed + 1),
  ];

  const meta: RegionsMeta = {};
  ordered.forEach((region, index) => {
    meta[region.id] = {
      id: region.id,
      index,
      disabled: region.id === id ? false : (region.meta?.disabled ?? false),
    };
  });

  return meta;
}

function RegionEditor(p: {
  regions: RegionWithMeta[];
  rows: SetlistRow[];
  query: string;
}) {
  const {
    data: { blocks },
    actions: { updateRegionMeta, updateBlocks },
  } = useReaper();

  /** Writes the blocks in setlist order, so what is stored in the project reads like the programme looks. */
  const writing = (starts: number[], names: Record<number, string>) => {
    const order = new Map(p.regions.map((region, index) => [region.id, index]));
    updateBlocks({
      starts: [...starts].sort(
        (a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0),
      ),
      names,
    });
  };

  /** Marks a song as the beginning of a block, or takes the mark off and forgets the name with it. */
  const setBlockStart = (regionId: number, on: boolean) => {
    const current = blocks();
    const starts = on
      ? [...current.starts, regionId]
      : current.starts.filter((id) => id !== regionId);
    const names = { ...current.names };
    if (!on) {
      delete names[regionId];
    }

    writing(starts, names);
  };

  const renameBlock = (regionId: number, name: string) => {
    const names = { ...blocks().names };
    if (name.trim() === "") {
      delete names[regionId];
    } else {
      names[regionId] = name.trim();
    }

    writing(blocks().starts, names);
  };

  /**
   * Switching a song off, or back on. A block belongs to the place in the programme, not to the song that happened to
   * stand there: switching off the song that opens a block hands the block — and its name — to the next song played,
   * so the break does not disappear from the setlist. A song switched back on joins the programme at its end.
   */
  const toggleSong = (region: RegionWithMeta, off: boolean) => {
    if (!off) {
      updateRegionMeta(appendToProgramme(p.regions, region.id));
      return;
    }

    // The next song is read from the order as it stands now: once the song is switched off it moves to the bottom of
    // the list, and the place it held in the programme — the place the block belongs to — is gone.
    const played = p.regions.filter((item) => !item.meta?.disabled);
    const next = played[played.findIndex((item) => item.id === region.id) + 1];

    updateRegionMeta(setEnabled(p.regions, [region.id], false));

    if (!blocks().starts.includes(region.id)) {
      return;
    }

    const names = { ...blocks().names };
    const name = names[region.id];
    delete names[region.id];
    if (next != null && name != null) {
      names[next.id] = name;
    }

    const starts = blocks().starts.filter((id) => id !== region.id);
    writing(next == null ? starts : [...starts, next.id], names);
  };

  return (
    <div class="flex flex-col">
      <For each={p.rows}>
        {(row) => {
          const region = row.region;
          const block = row.opens;
          const position = () =>
            p.regions.findIndex((item) => item.id === region.id);

          return (
            <div class="flex flex-col">
              <Show when={block}>
                {(open) => (
                  <BlockHeader
                    block={open()}
                    rename={(name) => renameBlock(region.id, name)}
                  />
                )}
              </Show>

              <div
                class="flex flex-row items-center"
                data-region-id={region.id}
              >
                <button
                  type="button"
                  data-action="move-up"
                  class="btn-round mr-1"
                  aria-label={t("moveUp")}
                  title={t("moveUp")}
                  disabled={position() <= 0}
                  onClick={() =>
                    updateRegionMeta(reorder(p.regions, region.id, -1))
                  }
                >
                  <Icons.Up />
                </button>
                <button
                  type="button"
                  data-action="move-down"
                  class="btn-round mr-1"
                  aria-label={t("moveDown")}
                  title={t("moveDown")}
                  disabled={position() >= p.regions.length - 1}
                  onClick={() =>
                    updateRegionMeta(reorder(p.regions, region.id, 1))
                  }
                >
                  <Icons.Down />
                </button>
                {/* Every card the same width, whatever the song is called. `flex-1` takes the card's own base size
                    out of the sum, so its width is the room left by the buttons and nothing else, and `min-w-0`
                    lets it give way to a long name: without it the name — one unbreakable run — held the card at
                    its own width, the row ran 24 pixels past the screen on ALEX's phone, and the block button
                    travelled with it. */}
                {/* `pr-11` on the card reserves the tick's strip rather than a padding on the text: the content box
                    itself ends before the tick, so no name of any length can reach it, and the reserve belongs to the
                    card rather than to the string inside it. Forty-four pixels is the tick's own inset (twelve from
                    the card's edge) plus its width plus a small gap; the tick is pinned to the card's right edge
                    instead of following the name, so every row's tick stands directly above the next one — ALEX asked
                    for that, and a column of ticks that wander with the length of a title is worth nothing. */}
                <button
                  type="button"
                  data-action="toggle-song"
                  aria-label={t("enableSong")}
                  title={t("enableSong")}
                  class={`btn-region relative my-1 flex h-11 min-w-0 flex-1 overflow-clip bg-gray-600 pl-3 pr-11 hover:text-gray-200 ${
                    !region.meta?.disabled && "selected"
                  }`}
                  onClick={() => toggleSong(region, !region.meta?.disabled)}
                >
                  <span class="relative truncate text-left">
                    {region.id}. <SongName name={region.name} query={p.query} />
                  </span>

                  {!region.meta?.disabled && (
                    <div class="absolute top-0 right-0 bottom-0 flex items-center px-3 opacity-70">
                      <Icons.Checked class="h-6 w-6" />
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  data-action="block-start"
                  aria-label={t("blockStartHint")}
                  title={t("blockStartHint")}
                  class={`btn-round ml-1 w-auto shrink-0 whitespace-nowrap px-2 text-xs ${
                    block != null ? "bg-emerald-600! text-white" : ""
                  }`}
                  onClick={() => setBlockStart(region.id, block == null)}
                >
                  {t("blockDefaultName")}
                </button>
              </div>
            </div>
          );
        }}
      </For>
    </div>
  );
}

/**
 * How long leaving the editor waits before the project is saved. ALEX had the same delay in his own build: flipping
 * out of the editor for a look at the stage list and straight back should not write the file at all.
 */
const SAVE_DELAY_MS = 2000;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Whether the editor is open is owned by `App`: with the editor open the transport steps aside and gives its room to
 * this list, so the two have to agree, and the layout is the thing that decides.
 */
export function Regions(p: {
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}) {
  const isEditing = () => p.editing;
  const setEditing = p.onEditingChange;
  const [query, setQuery] = createSignal("");

  /**
   * The search box belongs to the editor: on stage the setlist is what it is, and a leftover filter would quietly
   * hide songs from the drummer. Leaving the editor clears it.
   */
  const toggleEditing = (editing: boolean) => {
    setEditing(editing);

    if (editing) {
      // Back in the editor before the save went out: the person is evidently not finished, and there is nothing worth
      // writing to disk yet.
      if (saveTimer != null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      return;
    }

    setQuery("");

    // Leaving the editor saves the project. The order, the skipped songs and the blocks live in the project's state,
    // and that state reaches the .RPP only when the project is saved: a laptop that dies before the next save takes
    // the evening's programme with it.
    if (saveTimer != null) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveProject();
    }, SAVE_DELAY_MS);
  };

  const {
    actions: { updateRegionMeta, updateBlocks, saveProject },
  } = useReaper();

  const all = useSortedRegions();
  const playable = useFilteredSortedRegions();
  const setlist = useSetlist();
  const editorSetlist = useEditorSetlist();
  const timing = useTiming();

  /**
   * The rows the list shows. While a search is on, a block header is only honest when the song that opens the block
   * came through the filter as well, and an "end of block" mark would point at the wrong song — so both step aside.
   */
  const shown = createMemo(() => {
    const rows = (isEditing() ? editorSetlist() : setlist()).filter((row) =>
      matches(row.region, query()),
    );
    if (query().trim() === "") {
      return rows;
    }

    const kept = new Set(rows.map((row) => row.region.id));
    return rows.map((row) => ({
      ...row,
      opens:
        row.opens != null && kept.has(row.opens.regionId)
          ? row.opens
          : undefined,
      ends: undefined,
    }));
  });

  const nothingMatched = () => shown().length === 0;
  const emptyProject = () => all().length === 0;

  const emptyMessage = () => {
    if (emptyProject()) return t("noSongs");
    if (query().trim() !== "") return t("nothingFound");
    if (!isEditing() && playable().length === 0) return t("allSkipped");
    return t("nothingFound");
  };

  return (
    <div>
      <div class="mb-2 flex items-center gap-2">
        <h2 class="grow truncate font-extrabold text-m text-white leading-none tracking-tight">
          {isEditing() ? t("setlistEditor") : t("setlist")}
          <span class="ml-2 font-normal text-xs text-gray-500">
            {songsCount(timing().songs)} · {formatDuration(timing().total)}
          </span>
        </h2>
        <Toggle
          label={t("edit")}
          name="edit"
          value={isEditing()}
          onChange={toggleEditing}
        />
      </div>

      <Show when={isEditing()}>
        <div class="mb-2">
          <SearchInput
            value={query()}
            placeholder={t("searchPlaceholder")}
            onInput={setQuery}
          />
        </div>
      </Show>

      <Show when={isEditing()}>
        <div class="mb-2 flex gap-2">
          <button
            type="button"
            data-action="select-all"
            class="btn-primary grow rounded-lg disabled:opacity-40"
            disabled={all().length === 0}
            onClick={() => updateRegionMeta(includeAll(all()))}
          >
            ✓ {t("selectAll")}
          </button>
          <button
            type="button"
            data-action="reset-all"
            class="btn-primary grow rounded-lg disabled:opacity-40"
            disabled={all().length === 0}
            onClick={() => {
              updateRegionMeta(resetOrder(all(), true));

              // A clean sheet has no blocks either: they are part of the arrangement the button is undoing, and
              // leaving them behind left the next programme starting from somebody else's breaks.
              updateBlocks({ starts: [], names: {} });
            }}
          >
            ✕ {t("resetAll")}
          </button>
        </div>
        <p class="mb-2 text-xs text-gray-500">{t("saveHint")}</p>
      </Show>

      <Show
        when={!nothingMatched()}
        fallback={
          <p class="py-6 text-center text-gray-500">{emptyMessage()}</p>
        }
      >
        <Show
          when={isEditing()}
          fallback={<RegionList rows={shown()} query={query()} />}
        >
          <RegionEditor regions={all()} rows={shown()} query={query()} />
        </Show>
      </Show>
    </div>
  );
}
