import deepEqual from "deep-equal";
import {
  type Accessor,
  createComputed,
  createContext,
  createMemo,
  createSignal,
  type JSX,
  onCleanup,
  useContext,
} from "solid-js";

import { initializeClient } from "./ClientLoop";
import { onReply } from "./ResponseParser";
import {
  type CurrentTime,
  type Marker,
  PlayState,
  type Region,
  type RegionsMarkers,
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
    regions: Accessor<Region[]>;
    regionMeta: Accessor<RegionsMeta>;
    regionMarkers: Accessor<RegionsMarkers>;
  };
  actions: {
    subscribe(request: string, interval: number): () => void;
    moveToRegion(region: Region): void;
    moveToMarker(marker?: [Marker, Region]): void;
    toggleRepeat(): void;
    updateRegionMeta(meta: RegionsMeta): void;
    play(): void;
    pause(): void;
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
    regions: () => [],
    regionMeta: () => ({}),
    regionMarkers: () => ({}),
  },
  actions: {
    subscribe: () => () => {},
    moveToRegion: () => {},
    moveToMarker: () => {},
    toggleRepeat: () => {},
    updateRegionMeta: () => {},
    play: () => {},
    pause: () => {},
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
  const [markers, setMarkers] = createSignal<Marker[]>([], {
    equals: deepEqual,
  });

  const [regionRawMeta, setRawRegionMeta] = createSignal<string>("");
  const [regionMeta, setRegionMeta] = createSignal<RegionsMeta>({});

  const regionMarkers = createMemo<RegionsMarkers>(() =>
    regions()
      .map((region) => ({
        id: region.id,
        markers: markers().filter(
          ({ startTime }) =>
            startTime >= region.startTime && startTime <= region.endTime,
        ),
      }))
      .reduce((acc, { id, markers }) => {
        acc[id] = markers;
        return acc;
      }, {} as RegionsMarkers),
  );

  createComputed(() => setRegionMeta(parseRegionMeta(regionRawMeta())));

  const [client, destroyClient] = initializeClient(p.interval, {
    onReply: (result) =>
      onReply(result, {
        setPlayState,
        setRepeat,
        setRecording,
        setCurrentTime,
        setRegions,
        setMarkers,
        setRawRegionMeta,
      }),
    onStatus,
  });
  onCleanup(destroyClient);

  for (const sub of p.subscriptions) {
    client.subscribe(sub.request, sub.interval);
  }

  const context: Reaper = {
    data: {
      currentTime,
      playState,
      recording,
      repeat,
      connected,
      regions,
      regionMeta,
      regionMarkers,
    },
    actions: {
      subscribe: client.subscribe,
      play() {
        client.run({ type: "Play" }, false);
      },
      pause() {
        if (playState() === PlayState.Playing) {
          client.run({ type: "Pause" }, false);
        }
      },
      stop() {
        client.run({ type: "Stop" }, false);
      },
      moveToRegion(region) {
        client.run(
          { type: "Move", start: region.startTime, end: region.endTime },
          false,
        );
      },
      moveToMarker(markerAndRegion) {
        if (markerAndRegion == null) return;
        const [marker, region] = markerAndRegion;
        client.run(
          {
            type: "Move",
            pos: marker.startTime,
            start: region.startTime,
            end: region.endTime,
          },
          false,
        );
      },
      toggleRepeat() {
        client.run({ type: "ToggleRepeat" }, false);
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
