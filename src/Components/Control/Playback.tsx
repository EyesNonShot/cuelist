import { createSignal, type JSX, Show } from "solid-js";
import { useReaper } from "../../Data/Context";
import {
  blockTitle,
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
    data: { playState, repeat, recording, connected, commandLost },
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
        {/* The state sits on the app's centre line, where the transport and the screen below it sit: measured, it used
            to hug the left edge with its centre 154 pixels off the centre of everything else, which reads as a mistake
            on a screen where every other row is centred. The About button keeps the right corner to itself. */}
        <div class="relative flex items-center justify-center gap-2">
          {/* The state in a word in both cases, with the dot only for the colour: ALEX asked for online and offline,
              and a state that is named only when it is broken is half a status. */}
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
            <span>{online() ? t("online") : t("offline")}</span>
          </span>
          <button
            type="button"
            data-action="about"
            onClick={() => setAboutOpen(true)}
            class="absolute right-0 shrink-0 rounded-md px-2 py-0.5 text-xs text-gray-400 hover:bg-gray-700 hover:text-white"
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

        <div class="flex items-center gap-1.5 text-xs">
          {/* Which part of the programme we are in, and the one warning that matters here: the break is next. */}
          <Show when={currentBlock()}>
            {(info) => (
              <span
                data-block-current={info().block.regionId}
                class="chip min-w-0 border-transparent text-gray-400"
              >
                <span class="truncate">{blockTitle(info().block)}</span>
                <Show when={info().last}>
                  <span
                    data-block-end-warning
                    class="shrink-0 border-amber-500/60 bg-amber-500/15 text-amber-200"
                  >
                    {t("lastSongOfBlock")}
                  </span>
                </Show>
              </span>
            )}
          </Show>

          <span class="ml-auto flex items-center gap-1.5">
            {/* Not a control: repeat has no place on stage. But if it is on in REAPER, the song will not stop at the
                end of its region, and that is worth saying before it happens. */}
            <Show when={repeat()}>
              <span
                data-repeat-on
                class="chip border-amber-500/60 bg-amber-500/15 text-amber-300"
              >
                <Icons.Repeat class="h-3.5 w-3.5" />
                {t("repeatOn")}
              </span>
            </Show>
            <Show when={recording()}>
              <span class="chip border-red-500/60 bg-red-500/15 text-red-300">
                {t("recording")}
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
