import { For, onCleanup, onMount, Show } from "solid-js";
import { BRAND } from "../../brand";
import { t } from "../../i18n";
import { Logo } from "./Logo";

interface Link {
  label: string;
  href: string;
  hint?: string;
}

function links(): Link[] {
  const links: Link[] = [];
  const { site, telegram, github } = BRAND.links;

  if (site !== "") links.push({ label: t("site"), href: site });
  if (telegram !== "") links.push({ label: t("telegram"), href: telegram });
  if (github !== "") links.push({ label: t("github"), href: github });

  return links;
}

/** Whether there is anywhere to send a message at all. A link to a website is not one, so the guard asks for an address. */
function canWrite(): boolean {
  return (
    BRAND.author.email !== "" ||
    BRAND.links.telegram !== "" ||
    BRAND.links.github !== ""
  );
}

/**
 * The two facts worth having out of the user-agent string, which is otherwise a museum of compatibility relics:
 * "Mozilla/5.0" from the nineties, "AppleWebKit ... like Gecko", and "Safari" inside Chrome. What is left is the
 * system and the browser, which is what a report actually needs — and the shorter string is also the politer one,
 * since a full user agent is a fingerprint of the reader's device.
 */
function describeBrowser(): string {
  const ua = navigator.userAgent;
  const parts: string[] = [];

  const android = /Android (\d+(?:\.\d+)?)/.exec(ua);
  const ios = /OS (\d+[_.]\d+)/.exec(ua);
  if (android) {
    parts.push(`Android ${android[1]}`);
  } else if (/iPhone|iPad|iPod/.test(ua)) {
    parts.push(ios ? `iOS ${ios[1].replace("_", ".")}` : "iOS");
  } else if (/Windows/.test(ua)) {
    parts.push("Windows");
  } else if (/Mac OS X/.test(ua)) {
    parts.push("macOS");
  } else if (/Linux/.test(ua)) {
    parts.push("Linux");
  }

  // Edge and Opera carry "Chrome" in their user agents, so they have to be asked about first.
  const edge = /Edg\/(\d+)/.exec(ua);
  const opera = /OPR\/(\d+)/.exec(ua);
  const chrome = /Chrome\/(\d+)/.exec(ua);
  const firefox = /Firefox\/(\d+)/.exec(ua);
  const safari = /Version\/(\d+)[.\d]* Safari/.exec(ua);
  if (edge) {
    parts.push(`Edge ${edge[1]}`);
  } else if (opera) {
    parts.push(`Opera ${opera[1]}`);
  } else if (chrome) {
    parts.push(`Chrome ${chrome[1]}`);
  } else if (firefox) {
    parts.push(`Firefox ${firefox[1]}`);
  } else if (safari) {
    parts.push(`Safari ${safari[1]}`);
  }

  return parts.join(" · ");
}

/** What the app can say about itself, so a letter arrives useful without anyone having to look the version up. */
function techDetails(): string {
  return [
    `${BRAND.name} ${BRAND.version} · ${BRAND.build}`,
    describeBrowser(),
    `${window.innerWidth}×${window.innerHeight}`,
  ]
    .filter((part) => part !== "")
    .join(" · ");
}

/** A letter to the project's address: the user's own words at the top, the app's details below a separator. */
function letterHref(subject: string, intro: string): string {
  const body = [intro, "", "---", techDetails()].join("\n");
  return `mailto:${BRAND.author.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function reportHref(): string {
  return letterHref(t("reportSubject"), t("reportIntro"));
}

/**
 * The same letter, but about paid work rather than about a problem. Its own subject and its own opening line, so the
 * author sees at a glance which of the two arrived.
 */
function workHref(): string {
  return letterHref(t("customWorkSubject"), t("customWorkIntro"));
}

/** Who wrote the app and how to reach them: the whole point of this screen is the list of contacts. */
export function About(p: { onClose: () => void }) {
  onMount(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") p.onClose();
    };
    document.addEventListener("keydown", onKey);
    onCleanup(() => document.removeEventListener("keydown", onKey));
  });

  return (
    <div class="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-2 sm:items-center">
      <button
        type="button"
        aria-label={t("close")}
        class="absolute inset-0 h-full w-full cursor-default"
        onClick={p.onClose}
      />
      <div
        data-about
        class="relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-gray-700 bg-gray-800 p-4 pt-10 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={t("about")}
      >
        {/* Out of the flow, in the corner: the screen below is centre-aligned, and a Close button sitting in the header
            row would have pushed the mark and the name off centre. */}
        <button
          type="button"
          onClick={p.onClose}
          class="absolute top-3 right-3 rounded-md px-2 py-1 text-sm text-gray-400 hover:bg-gray-700 hover:text-white"
        >
          {t("close")}
        </button>
        {/* The mark the app wears on the phone, then the name and the one line that says what it is. The tagline comes
            from the dictionary, not from brand.json: ALEX asked for every word on this screen to follow the reader's
            language, and a single-language line in a bilingual screen was the one thing that did not.

            Centre-aligned from here down, licence included. ALEX asked for the buttons to be centred and the prose to
            follow: buttons in the middle with text ragged on the left read as an accident, not as a decision. */}
        <div class="mb-4 flex flex-col items-center gap-2 text-center">
          <Logo class="h-12 w-12" />
          <h2 class="text-lg font-semibold text-white">{BRAND.name}</h2>
          <p class="text-sm text-gray-400">{t("tagline")}</p>
        </div>

        <dl class="mb-4 space-y-1 text-center text-sm text-gray-300">
          <div class="flex flex-wrap items-baseline justify-center gap-x-2">
            <dt class="text-gray-500">{t("version")}</dt>
            <dd class="font-mono">
              {BRAND.version}
              <span class="text-gray-500"> · {BRAND.build}</span>
            </dd>
          </div>
          <div class="flex flex-wrap items-baseline justify-center gap-x-2">
            <dt class="text-gray-500">{t("author")}</dt>
            <dd>
              {/* The name leads to the profile he publishes under — the same one the licence line and the commits carry.
                  Where it is missing the name stands on its own, so an empty brand.json never makes a dead link. */}
              <Show when={BRAND.author.url !== ""} fallback={BRAND.author.name}>
                <a
                  href={BRAND.author.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  class="underline hover:text-gray-100"
                >
                  {BRAND.author.name}
                </a>
              </Show>
              {BRAND.author.role !== "" && ` — ${BRAND.author.role}`}
            </dd>
          </div>
        </dl>

        {/* The invitation to write appears only when there is somewhere to write. A site link is not a place to send a
            message, so the guard asks for an address rather than for any link at all. */}
        <Show when={canWrite()}>
          <p class="mb-2 text-center text-sm text-gray-200">{t("aboutHint")}</p>

          {/* One tap, and the letter opens with the version, the build, the browser and the screen already written in:
              a report is useful without the user hunting for any of it. Nothing leaves the app by itself — the message
              goes out from their own mail program, which is exactly what the privacy line promises. */}
          <a
            data-report-problem
            href={reportHref()}
            class="mb-4 flex items-center justify-center rounded-lg border border-emerald-500/60 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            {t("reportProblem")}
          </a>
        </Show>

        <Show when={links().length > 0 || BRAND.links.donate !== ""}>
          <h3 class="mt-4 mb-2 text-center text-xs font-semibold tracking-wide text-gray-500 uppercase">
            {t("contacts")}
          </h3>
          <div class="mb-4 flex flex-col gap-2">
            {/* First in the list, and the only coloured row in it: everything else here is a way to reach the project,
                while this one is about money. ALEX asked for it to stand above the grey buttons, in the app's own
                amber — the colour of the repeat marker — rather than in Boosty's orange, which would fight the green
                of the report button two blocks up. */}
            <Show when={BRAND.links.donate !== ""}>
              <a
                data-support-project
                href={BRAND.links.donate}
                target="_blank"
                rel="noreferrer noopener"
                class="flex items-center justify-center rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                {t("donate")}
              </a>
            </Show>
            <For each={links()}>
              {(link) => (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  class="flex items-center justify-center rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-600"
                >
                  {link.label}
                </a>
              )}
            </For>
          </div>
        </Show>

        {/* Paid work: the app is free and stays free, and this is what pays for it. ALEX asked for a clear action
            rather than a "write to me as well", so the box carries its own button and its own letter. */}
        <Show when={canWrite()}>
          <div class="mb-4 rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2">
            <p class="text-center text-sm text-gray-200">{t("customWork")}</p>
            <Show when={BRAND.author.email !== ""}>
              <a
                data-custom-work
                href={workHref()}
                class="mt-2 flex items-center justify-center rounded-lg border border-gray-500 bg-gray-600 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-500"
              >
                {t("customWorkAction")}
              </a>
            </Show>
          </div>
        </Show>

        <p class="mt-4 mb-4 text-center text-xs text-gray-500">
          {t("privacy")}
        </p>

        {/* His own line first, and the upstream as what it is: a part of this work. MIT asks for the original notice to
            be kept, not for it to be the headline — the old wording read as if the app were somebody else's. */}
        <div class="border-t border-gray-700 pt-3 text-center text-xs text-gray-500">
          <p>
            {t("licence")}: {BRAND.upstream.licence} · ©{" "}
            {BRAND.build.slice(0, 4)} {BRAND.author.name}
          </p>
          <p>
            {t("includes")}{" "}
            <a
              href={BRAND.upstream.url}
              target="_blank"
              rel="noreferrer noopener"
              class="underline hover:text-gray-300"
            >
              {BRAND.upstream.name}
            </a>
            , {BRAND.upstream.copyright} ({BRAND.upstream.licence})
          </p>
        </div>
      </div>
    </div>
  );
}
