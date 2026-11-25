import type { Region } from "./State";

/** The song the cursor is inside, if any. Everything about "what is playing now" starts here. */
export function regionAt(
  regions: Region[],
  seconds: number,
): Region | undefined {
  const position = Math.max(seconds, 0);

  return regions.find(
    (region) =>
      position >= Math.floor(region.startTime) &&
      position <= Math.ceil(region.endTime),
  );
}
