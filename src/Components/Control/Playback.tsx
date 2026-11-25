import { createSignal, type JSX, Show } from "solid-js";
import { BRAND } from "../../brand";
import { useReaper } from "../../Data/Context";
import {
  textColor,
  useCurrentRegion,
  useNextSong,
  usePreviousSong,
  useRemainingTime,
} from "../../Data/Selectors";
import { PlayState } from "../../Data/State";
import { formatRemaining } from "../../format";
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
    data: { playState, repeat, recording, connected },
    actions: { play, stop, moveToRegion, toggleRepeat },
  } = useReaper();

  const previous = usePreviousSong();
  const next = useNextSong();
  const region = useCurrentRegion();
  const remaining = useRemainingTime();

  const [aboutOpen, setAboutOpen] = createSignal(false);

  const playing = () => playState() === PlayState.Playing;
  const online = () => connected();

  return (
    <nav class="z-20 w-full shrink-0 border-b border-gray-700 bg-gray-800">
      <div class="mx-auto flex w-full max-w-md flex-col gap-1.5 p-2">
        <div class="flex items-center justify-between gap-2">
          <span class="flex min-w-0 items-center gap-1.5">
            <span
              data-status={online() ? "online" : "offline"}
              title={online() ? t("online") : t("offline")}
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
              {!online() && <span>{t("offline")}</span>}
            </span>
            <span class="truncate text-xs font-semibold tracking-wide text-gray-400 uppercase">
              {BRAND.name}
            </span>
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

        {!online() && <p class="text-xs text-red-300">{t("offlineHint")}</p>}

        <div class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-2 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div class="min-w-0">
            <Show
              when={region()}
              fallback={<span class="text-gray-500">{t("noSong")}</span>}
            >
              {(current) => (
                <span
                  class={`inline-block max-w-full truncate rounded-md px-1.5 py-0.5 text-xl leading-tight font-semibold ${textColor(
                    current().color,
                  )}`}
                  style={
                    current().color != null
                      ? { "background-color": current().color }
                      : {}
                  }
                >
                  {current().name}
                </span>
              )}
            </Show>
          </div>

          <span class="shrink-0 font-mono text-lg text-gray-300">
            {remaining() != null ? formatRemaining(remaining() ?? 0) : ""}
          </span>
        </div>

        <div class="flex items-center justify-end gap-1.5 text-xs">
          <Show when={repeat()}>
            <button
              type="button"
              onClick={toggleRepeat}
              title={t("repeatOn")}
              class="chip border-amber-500/60 bg-amber-500/15 text-amber-300"
            >
              <Icons.Repeat class="h-3.5 w-3.5" />
              <span class="hidden sm:inline">{t("repeatOn")}</span>
            </button>
          </Show>
          <Show when={recording()}>
            <span class="chip border-red-500/60 bg-red-500/15 text-red-300">
              {t("recording")}
            </span>
          </Show>
        </div>
      </div>

      <Show when={aboutOpen()}>
        <About onClose={() => setAboutOpen(false)} />
      </Show>
    </nav>
  );
}
