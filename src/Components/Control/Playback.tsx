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
 */
export function Playback() {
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

        {/* Under the screen: the state of the show, with a mark to each side for what REAPER is doing to it. The side
            slots keep their width even when empty, so the state never shifts when a mark comes or goes — the lesson
            the song cards in the editor taught. The block's own name is not repeated here: it stands in the setlist,
            and the list is scrolled to the song being played. */}
        <div class="flex items-center justify-center gap-2 text-xs">
          <span class="flex w-8 shrink-0 items-center justify-end gap-1">
            <Show when={currentBlock()?.last}>
              <span
                data-block-end-warning
                title={t("lastSongOfBlock")}
                class="text-amber-300"
              >
                {/* The square that ends a recording anywhere else: here it means the block ends with this song. */}
                <Icons.Stop class="h-3.5 w-3.5" />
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

          {/* Both slots are the same width so the state stays on the centre line whether a mark is there or not. */}
          <span class="flex w-8 shrink-0 items-center justify-start gap-1">
            {/* Not a control: repeat has no place on stage. But if it is on in REAPER, the song will not stop at the
                end of its region, and that is worth saying before it happens. An icon, not a sentence: ALEX asked for
                marks here, and the words live in the tooltip and in the manual. */}
            <Show when={repeat()}>
              <span data-repeat-on title={t("repeatOn")} class="text-amber-300">
                <Icons.Repeat class="h-3.5 w-3.5" />
              </span>
            </Show>
            {/* The same yellow S REAPER puts on a soloed track, because that is the letter ALEX already reads there.
                Soloing one track silences every other one, so on a playback machine this is a silent show. */}
            <Show when={soloed()}>
              <span
                data-solo-on
                title={t("soloOn")}
                class="font-bold text-amber-300 text-sm leading-none"
              >
                S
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
