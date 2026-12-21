import { createSignal, type JSX, Show } from "solid-js";
import { BRAND } from "../../brand";
import { useReaper } from "../../Data/Context";
import {
  useCurrentBlock,
  useCurrentRegion,
  useNextSong,
  usePreviousSong,
  useRemainingTime,
} from "../../Data/Selectors";
import { PlayState } from "../../Data/State";
import { formatRemaining, formatTime } from "../../format";
import { t } from "../../i18n";
import { About } from "../UI/About";
import { Icons } from "../UI/Icons";

function TransportButton(p: {
  label: string;
  onClick: () => void;
  action: "prev" | "playstop" | "next";
  disabled?: boolean;
  selected?: boolean;
  children: JSX.Element;
}) {
  return (
    <button
      type="button"
      aria-label={p.label}
      title={p.label}
      data-action={p.action}
      disabled={p.disabled}
      onClick={p.onClick}
      class="btn-transport"
      classList={{
        "is-selected": p.selected === true,
      }}
    >
      {p.children}
    </button>
  );
}

/**
 * What is playing now, how much is left in it, and the transport itself: the part that must never scroll away.
 *
 * On stage there are three buttons and no pause: a song either plays to its end or is stopped and started over.
 * Previous and next move between songs, not between parts of one song.
 *
 * While the setlist editor is open the three keys step aside and the room goes to the list: with the keyboard up a
 * phone has none to spare, and the programme is not rearranged with the transport in reach. The display stays — it
 * still says which song the transport is sitting in.
 */
export function Playback(p: { editing: boolean }) {
  const {
    data: { playState, repeat, soloed, connected, commandLost },
    actions: { play, stop, moveToRegion },
  } = useReaper();

  const previous = usePreviousSong();
  const next = useNextSong();
  const region = useCurrentRegion();
  const remaining = useRemainingTime();
  const currentBlock = useCurrentBlock();

  const [aboutOpen, setAboutOpen] = createSignal(false);

  const playing = () => playState() === PlayState.Playing;
  const online = () => connected();

  /** What the display shows on its second line: the time left while playing, the length of the song while stopped. */
  const displayTime = () => {
    const current = region();
    if (current == null) {
      return "";
    }

    const left = remaining();
    return left != null
      ? formatRemaining(left)
      : formatTime(current.endTime - current.startTime);
  };

  return (
    <nav class="z-20 w-full shrink-0 border-b border-gray-700 bg-gray-800">
      <div class="mx-auto flex w-full max-w-md flex-col gap-1.5 p-2">
        {/* The name and the way into About, and nothing else: the state of the show moved under the screen, where a
            status belongs, and the name in this corner now reads as a name rather than as part of a status. */}
        <div class="flex items-center justify-between gap-2">
          <span class="truncate text-xs font-semibold tracking-wide text-gray-400 uppercase">
            {BRAND.name}
          </span>
          <button
            type="button"
            data-action="about"
            onClick={() => setAboutOpen(true)}
            class="shrink-0 rounded-md px-2 py-0.5 text-xs text-gray-400 hover:bg-gray-700 hover:text-white"
          >
            {t("about")}
          </button>
        </div>

        <Show when={!p.editing}>
          <div class="flex items-center justify-center gap-1.5">
            <TransportButton
              action="prev"
              label={t("prev")}
              disabled={previous() == null}
              onClick={() => {
                const song = previous();
                if (song != null) moveToRegion(song);
              }}
            >
              <Icons.Left class="h-1/2 w-1/2" />
            </TransportButton>

            <TransportButton
              action="playstop"
              label={playing() ? t("stop") : t("play")}
              selected={playing()}
              onClick={() => (playing() ? stop() : play())}
            >
              {playing() ? (
                <Icons.Stop class="h-1/2 w-1/2" />
              ) : (
                <Icons.Play class="h-1/2 w-1/2" />
              )}
            </TransportButton>

            <TransportButton
              action="next"
              label={t("next")}
              disabled={next() == null}
              onClick={() => {
                const song = next();
                if (song != null) moveToRegion(song);
              }}
            >
              <Icons.Right class="h-1/2 w-1/2" />
            </TransportButton>
          </div>
        </Show>

        {!online() && (
          <p class="text-center text-xs text-red-300">{t("offlineHint")}</p>
        )}

        <Show when={commandLost()}>
          <p
            data-command-lost
            class="rounded-md border border-amber-500/50 bg-amber-500/15 px-2 py-1 text-center text-xs text-amber-200"
          >
            {t("commandLost")}
          </p>
        </Show>

        <div class="lcd">
          <span class="lcd-name" classList={{ "is-empty": region() == null }}>
            {region()?.name ?? t("noSong")}
          </span>
          <span class="lcd-time">{displayTime()}</span>
        </div>

        {/* Under the screen: the state of the show on the centre line, with what REAPER is doing to it pushed to the
            edges — the block's last song on the left, a soloed track on the right. The sides take an equal share of the
            row, so the state keeps the centre whether a mark is there or not. The block's own name is not repeated
            here: it stands in the setlist, and the list is scrolled to the song being played. */}
        <div class="flex items-center justify-center gap-2 text-xs">
          <span class="flex flex-1 items-center justify-start gap-1">
            <Show when={currentBlock()?.last}>
              <span
                data-block-end-warning
                title={t("lastSongOfBlock")}
                class="text-amber-300"
              >
                {/* Words, not a mark: ALEX looked at the square and said it does not read. He was right — a filled
                    square means "stop" on the key above, and nothing at all here. */}
                {t("lastTrack")}
              </span>
            </Show>
          </span>

          <span
            data-status={online() ? "online" : "offline"}
            title={online() ? t("online") : t("offlineHint")}
            class="chip shrink-0 border-transparent px-1"
            classList={{
              "border-red-500/60 bg-red-500/15 text-red-300": !online(),
            }}
          >
            <span
              class="h-2 w-2 rounded-full"
              classList={{
                "bg-emerald-400": online(),
                "bg-red-500": !online(),
              }}
            />
            <span>{t(online() ? "online" : "offline")}</span>
          </span>

          {/* Equal shares again, right-aligned: a solo is the loudest thing this row can say, so it holds the right
              edge. The repeat mark keeps it company but stays quiet beside it. */}
          <span class="flex flex-1 items-center justify-end gap-1.5">
            {/* Not a control: repeat has no place on stage. But if it is on in REAPER, the song will not stop at the
                end of its region, and that is worth saying before it happens. The words live in the tooltip and in the
                manual; the mark is enough here, and ALEX reads it. */}
            <Show when={repeat()}>
              <span data-repeat-on title={t("repeatOn")} class="text-amber-300">
                <Icons.Repeat class="h-3.5 w-3.5" />
              </span>
            </Show>
            {/* Words rather than REAPER's yellow S, and red rather than amber: a soloed track is not a warning about
                what may happen, it is the sound already gone. ALEX asked for the words, then for the colour. */}
            <Show when={soloed()}>
              <span data-solo-on title={t("soloOn")} class="text-red-400">
                {t("soloOnTag")}
              </span>
            </Show>
          </span>
        </div>
      </div>

      <Show when={aboutOpen()}>
        <About onClose={() => setAboutOpen(false)} />
      </Show>
    </nav>
  );
}
