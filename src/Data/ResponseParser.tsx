import { type CurrentTime, PlayState, type Region } from "./State";

interface Setters {
  setPlayState(state: PlayState): void;
  setSoloed(soloed: boolean): void;
  setRepeat(repeat: boolean): void;
  setCurrentTime(time: CurrentTime): void;
  setRegions(regions: Region[]): void;
  setRawRegionMeta(meta: string): void;
  setRawBlockStarts(meta: string): void;
  setRawBlockNames(meta: string): void;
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
    setSoloed,
    setRepeat,
    setCurrentTime,
    setRegions,
    setRawRegionMeta,
    setRawBlockStarts,
    setRawBlockNames,
  }: Setters,
) {
  let regionStrings: string[][] = [];
  // Whether any track in the project is soloed, gathered across the whole reply: soloing one track silences every other
  // one, so on a playback machine a single solo is a silent show. Only a reply that actually carried track lines may
  // speak about them — the transport answers ten times a second and carries none.
  let anySoloed = false;
  let sawTracks = false;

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
      /*
       * The track line has fourteen fields and mute and solo are not among them: they live in `flags`, and REAPER does
       * not document the bits. Measured on ALEX's machine on 08.12.2026 — an ordinary track reads 128, the same track
       * with mute on reads 136 (+0x08), and with solo on reads 176 (+0x10 and +0x20). The two solo bits never appear
       * for a mute, which is what makes them usable: 0x30 means soloed, and 0x08 is deliberately left alone.
       */
      case "TRACK": {
        sawTracks = true;
        const flags = Number.parseInt(tokens[3], 10);
        if ((flags & 0x30) !== 0) {
          anySoloed = true;
        }
        break;
      }
      case "PROJEXTSTATE": {
        if (tokens[1] !== "BANDUI") {
          break;
        }
        if (tokens[2] === "regions") {
          setRawRegionMeta(tokens[3]);
        }
        if (tokens[2] === "blockStarts") {
          setRawBlockStarts(tokens[3]);
        }
        if (tokens[2] === "blockNames") {
          setRawBlockNames(tokens[3]);
        }
        break;
      }
    }
  }

  // Only a reply that carried tracks may say anything about them. Without this guard every transport answer — ten a
  // second, and none of them with a track line in it — reported "no solo", and the S flickered twice a second. The
  // upstream project keeps the same guard for its own track state; I left it out and ALEX saw the result.
  if (sawTracks) {
    setSoloed(anySoloed);
  }
}
