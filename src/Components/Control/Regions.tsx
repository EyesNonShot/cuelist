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
  type RegionWithMeta,
  useCurrentRegion,
  useFilteredSortedRegions,
  useSortedRegions,
} from "../../Data/Selectors";
import {
  type CurrentTime,
  PlayState,
  type Region,
  type RegionsMeta,
} from "../../Data/State";
import { formatTime, progressPercent, splitMatches } from "../../format";
import { t } from "../../i18n";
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

/** The setlist as it is played: tap a song to jump to it, the current one fills up as it plays. */
function RegionList(p: { regions: RegionWithMeta[]; query: string }) {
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

  // Keep the current song in view when playback moves on to it.
  createEffect(
    on(
      () => currentRegion()?.id,
      (id) => {
        if (id == null) return;
        list
          ?.querySelector(`[data-region-id="${id}"]`)
          ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      },
    ),
  );

  return (
    <div class="flex flex-col" ref={list}>
      <For each={p.regions}>
        {(region) => (
          <button
            type="button"
            data-region-id={region.id}
            class={`btn-region relative my-1 flex h-12 grow overflow-clip px-3 ${
              isCurrent(region) && `selected ${playStateClass(playState())}`
            }`}
            style={
              region.color != null ? { "background-color": region.color } : {}
            }
            onClick={() => moveToRegion(region)}
          >
            {isCurrent(region) && (
              <div
                class="absolute top-0 right-0 bottom-0 left-0 bg-black opacity-40"
                style={{
                  width: `${progressPercent(
                    region.startTime,
                    region.endTime,
                    currentTime().seconds,
                  )}%`,
                }}
              />
            )}

            {isCurrent(region) && (
              <SongProgress region={region} currentTime={currentTime()} />
            )}
            <div class="absolute top-0 bottom-0 left-0.5 flex items-center justify-center opacity-90">
              <div class="rounded-lg bg-neutral-900/40 p-1 font-normal text-base text-gray-200">
                {region.id}. <SongName name={region.name} query={p.query} />
              </div>
            </div>
          </button>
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
  shown: RegionWithMeta[];
  query: string;
}) {
  const {
    actions: { updateRegionMeta },
  } = useReaper();

  return (
    <div class="flex flex-col">
      <For each={p.shown}>
        {(region) => {
          const position = () =>
            p.regions.findIndex((item) => item.id === region.id);

          return (
            <div class="flex flex-row items-center" data-region-id={region.id}>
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
              <button
                type="button"
                data-action="toggle-song"
                aria-label={t("enableSong")}
                title={t("enableSong")}
                class={`btn-region relative my-1 flex h-11 grow overflow-clip bg-gray-600 px-3 hover:text-gray-200 ${
                  !region.meta?.disabled && "selected"
                }`}
                onClick={() =>
                  updateRegionMeta(
                    region.meta?.disabled
                      ? appendToProgramme(p.regions, region.id)
                      : setEnabled(p.regions, [region.id], false),
                  )
                }
              >
                <span class="relative truncate text-left">
                  {region.id}. <SongName name={region.name} query={p.query} />
                </span>

                {!region.meta?.disabled && (
                  <div class="absolute top-0 right-0 bottom-0 flex items-center px-3 opacity-70">
                    <Icons.Checked class="mr-1 h-6 w-6" />
                  </div>
                )}
              </button>
            </div>
          );
        }}
      </For>
    </div>
  );
}

export function Regions() {
  const [isEditing, setEditing] = createSignal(false);
  const [query, setQuery] = createSignal("");

  /**
   * The search box belongs to the editor: on stage the setlist is what it is, and a leftover filter would quietly
   * hide songs from the drummer. Leaving the editor clears it.
   */
  const toggleEditing = (editing: boolean) => {
    setEditing(editing);
    if (!editing) {
      setQuery("");
    }
  };

  const {
    actions: { updateRegionMeta },
  } = useReaper();

  const all = useSortedRegions();
  const playable = useFilteredSortedRegions();

  const shownAll = createMemo(() =>
    all().filter((region) => matches(region, query())),
  );
  const shownPlayable = createMemo(() =>
    playable().filter((region) => matches(region, query())),
  );

  const shown = () => (isEditing() ? shownAll() : shownPlayable());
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
            {t("songs")}: {shown().length}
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
            disabled={shownAll().length === 0}
            onClick={() =>
              updateRegionMeta(
                setEnabled(
                  all(),
                  shownAll().map((region) => region.id),
                  true,
                ),
              )
            }
          >
            ✓ {t("selectAll")}
          </button>
          <button
            type="button"
            data-action="reset-all"
            class="btn-primary grow rounded-lg disabled:opacity-40"
            disabled={shownAll().length === 0}
            onClick={() =>
              updateRegionMeta(
                setEnabled(
                  all(),
                  shownAll().map((region) => region.id),
                  false,
                ),
              )
            }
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
          fallback={<RegionList regions={shownPlayable()} query={query()} />}
        >
          <RegionEditor regions={all()} shown={shownAll()} query={query()} />
        </Show>
      </Show>
    </div>
  );
}
