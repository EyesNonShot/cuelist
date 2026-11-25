import { createSignal, type JSX, Show } from "solid-js";
import { BRAND } from "../../brand";
import { useReaper } from "../../Data/Context";
import {
  textColor,
  useCurrentMarker,
  useCurrentRegion,
  useNextMarker,
  usePreviousMarker,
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
  action: "prev" | "playpause" | "stop" | "next";
  disabled?: boolean;
  selected?: boolean;
  danger?: boolean;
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
        "is-danger": p.danger === true,
      }}
    >
      {p.children}
    </button>
  );
}

/** What is playing now, how much is left in it, and the transport itself: the part that must never scroll away. */
export function Playback() {
  const {
    data: { playState, repeat, recording, connected },
    actions: { play, pause, stop, moveToMarker, toggleRepeat },
  } = useReaper();

  const previous = usePreviousMarker();
  const next = useNextMarker();
  const region = useCurrentRegion();
  const marker = useCurrentMarker();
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

        <div class="flex items-stretch gap-2">
          <TransportButton
            action="prev"
            label={t("prev")}
            disabled={previous() == null}
            onClick={() => moveToMarker(previous())}
          >
            <Icons.Left class="h-8 w-8" />
          </TransportButton>

          <TransportButton
            action="playpause"
            label={playing() ? t("pause") : t("play")}
            selected={playing()}
            onClick={() => (playing() ? pause() : play())}
          >
            {playing() ? (
              <Icons.Pause class="h-9 w-9" />
            ) : (
              <Icons.Play class="h-9 w-9" />
            )}
          </TransportButton>

          <TransportButton
            action="stop"
            label={t("stop")}
            danger
            selected={playState() === PlayState.Stopped}
            onClick={stop}
          >
            <Icons.Stop class="h-9 w-9" />
          </TransportButton>

          <TransportButton
            action="next"
            label={t("next")}
            disabled={next() == null}
            onClick={() => moveToMarker(next())}
          >
            <Icons.Right class="h-8 w-8" />
          </TransportButton>
        </div>

        {!online() && <p class="text-xs text-red-300">{t("offlineHint")}</p>}

        <div class="flex items-baseline justify-between gap-2">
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

        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="min-w-0 truncate text-gray-400">
            <Show when={marker()}>
              {(current) => (
                <>
                  <span class="rounded bg-red-700 px-1 text-white">
                    {current().id}
                  </span>
                  {current().name !== "" && ` ${current().name}`}
                </>
              )}
            </Show>
          </span>

          <div class="flex shrink-0 gap-1.5">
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
      </div>

      <Show when={aboutOpen()}>
        <About onClose={() => setAboutOpen(false)} />
      </Show>
    </nav>
  );
}
