import deepEqual from "deep-equal";
import {
  type Accessor,
  createComputed,
  createContext,
  createSignal,
  type JSX,
  onCleanup,
  useContext,
} from "solid-js";

import { initializeClient } from "./ClientLoop";
import { onReply } from "./ResponseParser";
import { regionAt } from "./regionAt";
import {
  type Blocks,
  type CurrentTime,
  PlayState,
  type Region,
  type RegionsMeta,
} from "./State";

interface Reaper {
  data: {
    currentTime: Accessor<CurrentTime>;
    playState: Accessor<PlayState>;
    recording: Accessor<boolean>;
    repeat: Accessor<boolean>;
    /** False once REAPER has not answered a couple of requests in a row. */
    connected: Accessor<boolean>;
    /** True for a few seconds after transport commands were thrown away for waiting too long. */
    commandLost: Accessor<boolean>;
    regions: Accessor<Region[]>;
    regionMeta: Accessor<RegionsMeta>;
    blocks: Accessor<Blocks>;
  };
  actions: {
    subscribe(request: string, interval: number): () => void;
    /** Jumps to a song without starting it: on stage the drummer prepares the next song, then presses play. */
    moveToRegion(region: Region): void;
    updateRegionMeta(meta: RegionsMeta): void;
    /** Stores the blocks of the setlist in the project, where they travel with it. */
    updateBlocks(blocks: Blocks): void;
    /** Saves the project in REAPER, so that the setlist on screen reaches the .RPP on disk. */
    saveProject(): void;
    /** Starts the song the cursor is in from its beginning. */
    play(): void;
    /** Stops and leaves the cursor at the start of that song, so the next press starts it over. */
    stop(): void;
  };
}

const ReaperContext = createContext<Reaper>({
  data: {
    currentTime: () => ({ seconds: 0, beats: "0.0.0" }),
    playState: () => PlayState.Stopped,
    recording: () => false,
    repeat: () => false,
    connected: () => true,
    commandLost: () => false,
    regions: () => [],
    regionMeta: () => ({}),
    blocks: () => ({ starts: [], names: {} }),
  },
  actions: {
    subscribe: () => () => {},
    moveToRegion: () => {},
    updateRegionMeta: () => {},
    updateBlocks: () => {},
    saveProject: () => {},
    play: () => {},
    stop: () => {},
  },
});

export interface ReaperProps {
  interval: number;
  subscriptions: {
    request: string;
    interval: number;
  }[];
  children: JSX.Element;
}

/** `BANDUI/regions` holds the setlist order and the skipped songs, as `<1|0><region id>` pairs, comma separated. */
function parseRegionMeta(meta: string): RegionsMeta {
  const parsed = meta
    .split(",")
    .filter((item) => item !== "")
    .map((item, index) => ({
      id: Number.parseInt(item.slice(1), 10),
      index,
      disabled: item[0] === "0",
    }));

  return parsed.reduce((acc: RegionsMeta, next) => {
    if (!Number.isFinite(next.id)) {
      return acc;
    }
    acc[next.id] = next;
    return acc;
  }, {});
}

function serializeRegionMeta(meta: RegionsMeta): string {
  const values = Object.values(meta);
  values.sort((a, b) => a.index - b.index);
  return values
    .map(({ id, disabled }) => `${disabled ? "0" : "1"}${id}`)
    .join(",");
}

/** `BANDUI/blockStarts` holds the ids of the songs that begin a block, in setlist order, comma separated. */
function parseBlockStarts(raw: string): number[] {
  return raw
    .split(",")
    .map((item) => Number.parseInt(item.trim(), 10))
    .filter((id) => Number.isFinite(id));
}

function serializeBlockStarts(starts: number[]): string {
  return starts.join(",");
}

/**
 * `BANDUI/blockNames` holds the names the drummer gave the blocks, as `<region id>=<name>` pairs joined by `|`. The
 * name is kept next to the id of the song that opens the block, so inserting a block in the middle does not move the
 * names of the others the way a plain list of names would.
 */
function parseBlockNames(raw: string): Record<number, string> {
  const names: Record<number, string> = {};

  for (const pair of raw.split("|")) {
    const at = pair.indexOf("=");
    if (at <= 0) {
      continue;
    }

    const id = Number.parseInt(pair.slice(0, at).trim(), 10);
    const name = pair.slice(at + 1).trim();
    if (Number.isFinite(id) && name !== "") {
      names[id] = name;
    }
  }

  return names;
}

function serializeBlockNames(names: Record<number, string>): string {
  return Object.entries(names)
    .filter(([, name]) => name.trim() !== "")
    .map(([id, name]) => `${id}=${name.replaceAll(/[|=]/g, " ").trim()}`)
    .join("|");
}

export function ReaperProvider(p: ReaperProps) {
  const [currentTime, setCurrentTime] = createSignal(
    {
      seconds: 0,
      beats: "0.0.0",
    },
    {
      equals: deepEqual,
    },
  );
  const [playState, setPlayState] = createSignal(PlayState.Stopped);
  const [repeat, setRepeat] = createSignal(false);
  const [recording, setRecording] = createSignal(false);
  // Two failures in a row mean a real break rather than one lost packet, so a single hiccup does not flash red.
  const [connected, setConnected] = createSignal(true);
  let failures = 0;

  const onStatus = (online: boolean) => {
    if (online) {
      failures = 0;
      setConnected(true);
      return;
    }

    failures += 1;
    if (failures >= 2) {
      setConnected(false);
    }
  };
  const [regions, setRegions] = createSignal<Region[]>([], {
    equals: deepEqual,
  });

  const [regionRawMeta, setRawRegionMeta] = createSignal<string>("");
  const [regionMeta, setRegionMeta] = createSignal<RegionsMeta>({});

  const [blockStartsRaw, setRawBlockStarts] = createSignal<string>("");
  const [blockNamesRaw, setRawBlockNames] = createSignal<string>("");
  const [blocks, setBlocks] = createSignal<Blocks>(
    { starts: [], names: {} },
    { equals: deepEqual },
  );

  // A command that was thrown away is worth one clear sentence, not a permanent light on the panel.
  const [commandLost, setCommandLost] = createSignal(false);
  let lostTimer: ReturnType<typeof setTimeout> | undefined;
  const onExpired = () => {
    setCommandLost(true);
    if (lostTimer !== undefined) {
      clearTimeout(lostTimer);
    }
    lostTimer = setTimeout(() => setCommandLost(false), 4000);
  };
  onCleanup(() => {
    if (lostTimer !== undefined) {
      clearTimeout(lostTimer);
    }
  });

  createComputed(() => setRegionMeta(parseRegionMeta(regionRawMeta())));
  createComputed(() =>
    setBlocks({
      starts: parseBlockStarts(blockStartsRaw()),
      names: parseBlockNames(blockNamesRaw()),
    }),
  );

  const [client, destroyClient] = initializeClient(p.interval, {
    onReply: (result) =>
      onReply(result, {
        setPlayState,
        setRepeat,
        setRecording,
        setCurrentTime,
        // The songs are the sign that REAPER has finished loading the project: until they are there, commands wait,
        // because the load would wipe them (measured on a live restart).
        setRegions: (list) => {
          setRegions(list);
          client.setProjectReady(list.length > 0);
        },
        setRawRegionMeta,
        setRawBlockStarts,
        setRawBlockNames,
      }),
    onStatus,
    onExpired,
  });
  onCleanup(destroyClient);

  for (const sub of p.subscriptions) {
    client.subscribe(sub.request, sub.interval);
  }

  /** The song the transport is sitting in, which is what play and stop act on. */
  const song = () => regionAt(regions(), currentTime().seconds);

  /**
   * The song the app has already prepared: the time selection is the song and the cursor sits at its beginning. While
   * that holds, pressing play only has to play — the song starts from the top anyway, and sending the selection again
   * on every press was two commands for nothing. Preparing happens when a song is chosen, and again whenever the
   * cursor has been moved elsewhere or the project may have been reloaded.
   */
  let preparedSongId: number | undefined;

  createComputed(() => {
    // After a broken connection the project may have been reloaded behind it: prepare the song again before playing.
    if (!connected()) {
      preparedSongId = undefined;
    }
  });

  const context: Reaper = {
    data: {
      currentTime,
      playState,
      recording,
      repeat,
      connected,
      commandLost,
      regions,
      regionMeta,
      blocks,
    },
    actions: {
      subscribe: client.subscribe,
      play() {
        const current = song();
        if (current == null) {
          client.run({ type: "Play" }, false);
          return;
        }

        const atStart = Math.abs(currentTime().seconds - current.startTime) < 1;
        const prepared = preparedSongId === current.id;
        if (prepared && atStart) {
          client.run({ type: "Play" }, false);
          return;
        }

        preparedSongId = current.id;
        client.run(
          {
            type: "Play",
            region: { start: current.startTime, end: current.endTime },
          },
          false,
        );
      },
      stop() {
        const current = song();
        client.run(
          current == null
            ? { type: "Stop" }
            : { type: "Stop", rewindTo: current.startTime },
          false,
        );
      },
      moveToRegion(region) {
        preparedSongId = region.id;
        client.run(
          { type: "Move", start: region.startTime, end: region.endTime },
          false,
        );
      },
      updateRegionMeta(update) {
        const newState = setRegionMeta(update);
        client.run(
          {
            type: "SetRegionsMeta",
            value: serializeRegionMeta(newState),
          },
          true,
        );
      },
      updateBlocks(next) {
        const applied = setBlocks(next);
        client.run(
          {
            type: "SetBlocks",
            starts: serializeBlockStarts(applied.starts),
            names: serializeBlockNames(applied.names),
          },
          true,
        );
      },
      saveProject() {
        client.run({ type: "SaveProject" }, true);
      },
    },
  };

  return (
    <ReaperContext.Provider value={context}>
      {p.children}
    </ReaperContext.Provider>
  );
}

export function useReaper() {
  return useContext(ReaperContext);
}
