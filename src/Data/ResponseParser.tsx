import { type CurrentTime, type Marker, PlayState, type Region } from "./State";

interface Setters {
  setPlayState(state: PlayState): void;
  setRecording(recording: boolean): void;
  setRepeat(repeat: boolean): void;
  setCurrentTime(time: CurrentTime): void;
  setRegions(regions: Region[]): void;
  setMarkers(markers: Marker[]): void;
  setRawRegionMeta(meta: string): void;
}

function colorToRgba(color: string): string {
  const parsed = (Number.parseInt(color, 10) | 0x1000000).toString(16);
  return `#${parsed.substring(parsed.length - 6)}`;
}

/**
 * Parses the tab separated lines REAPER answers a `/_/` request with. The lines of one answer can cover several
 * requests, so the parser keeps the state it is building across the whole reply.
 */
export function onReply(
  result: string,
  {
    setPlayState,
    setRecording,
    setRepeat,
    setCurrentTime,
    setRegions,
    setMarkers,
    setRawRegionMeta,
  }: Setters,
) {
  let regionStrings: string[][] = [];
  let markerStrings: string[][] = [];

  const lines = result.split("\n");
  for (const line of lines) {
    const tokens = line.split("\t");
    if (tokens.length === 0) {
      continue;
    }

    switch (tokens[0]) {
      case "TRANSPORT": {
        if (tokens.length < 5) {
          continue;
        }

        setCurrentTime({
          seconds: Number.parseFloat(tokens[2]),
          beats: tokens[4],
        });

        const state = Number.parseInt(tokens[1], 10);
        setPlayState(
          ((state) => {
            if (state & 1) return PlayState.Playing;
            if (state & 2) return PlayState.Paused;
            return PlayState.Stopped;
          })(state),
        );

        setRecording((state & 4) !== 0);
        setRepeat(tokens[3] === "1");

        break;
      }
      case "REGION_LIST": {
        regionStrings = [];
        break;
      }
      case "REGION": {
        regionStrings.push(tokens);
        break;
      }
      case "REGION_LIST_END": {
        const newRegions = regionStrings.map(
          ([_cmd, name, id, startTime, endTime, color]) => ({
            name,
            id: Number.parseInt(id, 10),
            startTime: Number.parseFloat(startTime),
            endTime: Number.parseFloat(endTime),
            color: color === "0" ? undefined : colorToRgba(color),
          }),
        );

        setRegions(newRegions);
        break;
      }
      case "MARKER_LIST": {
        markerStrings = [];
        break;
      }
      case "MARKER": {
        markerStrings.push(tokens);
        break;
      }
      case "MARKER_LIST_END": {
        const newMarkers = markerStrings.map(
          ([_cmd, name, id, startTime, color]) => ({
            name,
            id: Number.parseInt(id, 10),
            startTime: Number.parseFloat(startTime),
            color: color === "0" ? undefined : colorToRgba(color),
          }),
        );

        setMarkers(newMarkers);
        break;
      }
      case "PROJEXTSTATE": {
        if (tokens[1] === "BANDUI" && tokens[2] === "regions") {
          setRawRegionMeta(tokens[3]);
        }
        break;
      }
    }
  }
}
