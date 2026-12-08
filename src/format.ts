/** `m:ss`, for song lengths and the time left, where a tenth of a second is noise. */
export function formatTime(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** The time left in the current song, shown as `-m:ss`. */
export function formatRemaining(seconds: number): string {
  return `-${formatTime(seconds)}`;
}

/** `m:ss`, or `h:mm:ss` once a programme runs past an hour: what a setlist or a block lasts, songs added up. */
export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, totalSeconds) : 0;
  const hours = Math.floor(safe / 3600);
  if (hours === 0) {
    return formatTime(safe);
  }

  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);

  return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

/** Position in the song as a percentage, clamped to 0..100. */
export function progressPercent(from: number, to: number, now: number): number {
  if (!(to > from)) {
    return 0;
  }

  return Math.max(0, Math.min(100, ((now - from) / (to - from)) * 100));
}

/** Case insensitive matching of a song name against the search box, used for the highlight too. */
export function splitMatches(
  text: string,
  query: string,
): { text: string; hit: boolean }[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") {
    return [{ text, hit: false }];
  }

  const haystack = text.toLowerCase();
  const parts: { text: string; hit: boolean }[] = [];
  let index = 0;

  while (index < text.length) {
    const at = haystack.indexOf(needle, index);
    if (at < 0) {
      parts.push({ text: text.slice(index), hit: false });
      break;
    }
    if (at > index) {
      parts.push({ text: text.slice(index, at), hit: false });
    }
    parts.push({ text: text.slice(at, at + needle.length), hit: true });
    index = at + needle.length;
  }

  return parts.length === 0 ? [{ text, hit: false }] : parts;
}
