import { createSignal, onCleanup, onMount, Show } from "solid-js";
import { BRAND } from "../../brand";
import { t } from "../../i18n";
import { GitHubIcon, MailIcon, TelegramIcon } from "./Icons";
import { Logo } from "./Logo";

/** Whether there is anywhere to send a message at all. A link to a website is not one, so the guard asks for an address. */
function canWrite(): boolean {
  return (
    BRAND.author.email !== "" ||
    BRAND.links.telegram !== "" ||
    BRAND.links.github !== ""
  );
}

/** Whether the contacts hold anything. The website alone counts: the manual lives there. */
function hasContacts(): boolean {
  return (
    BRAND.links.site !== "" ||
    BRAND.links.telegram !== "" ||
    BRAND.links.github !== "" ||
    BRAND.links.email !== ""
  );
}

/** The address without its scheme: "cuelist.ru" reads as a place, "https://cuelist.ru" reads as something to copy. */
function addressOf(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/**
 * The bot's address as Telegram itself understands it: "https://t.me/CueListBot" becomes
 * "tg://resolve?domain=CueListBot". Anything unparseable is left alone, so a changed brand.json cannot make a dead link.
 */
function telegramDeepLink(url: string): string {
  const name = /t\.me\/([^/?#]+)/.exec(url)?.[1];
  return name === undefined ? url : `tg://resolve?domain=${name}`;
}

/**
 * Sends the reader into Telegram itself rather than into a browser tab showing the t.me page.
 *
 * A plain https://t.me/... link is a universal link, and the phone is supposed to hand it to the app — but that depends
 * on the phone: ALEX pressed it and got a browser tab instead. The tg:// scheme goes straight to the app, and where there
 * is no app it does nothing at all, so if the page is still on screen a moment later the ordinary link is followed.
 */
function openTelegram(web: string): void {
  const started = Date.now();
  setTimeout(() => {
    if (document.visibilityState === "visible" && Date.now() - started < 2500) {
      window.location.href = web;
    }
  }, 1200);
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

/**
 * Copies the technical line to the clipboard and says whether it worked.
 *
 * The modern clipboard API needs a secure context, and this app is served over plain http on a local network, where that
 * API is simply absent. The old command still works there and answers honestly, so it is what is used.
 */
function copyDetails(): boolean {
  const field = document.createElement("textarea");
  field.value = techDetails();
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
}

/** The roads to the author. A problem may go anywhere, including a public issue; paid work cannot, so GitHub is left out. */
type Road = "telegram" | "email" | "github";

/**
 * One button that opens into the roads, because one road is not enough. Writing to the author was a single letter until
 * ALEX pressed it on a desktop with no mail program: the browser opened, and then nothing happened at all.
 *
 * Telegram reaches him on anything and cannot be handed the details in the address, so they are copied instead and the
 * reader pastes them. The letter carries them by itself. GitHub opens an issue with them already written in.
 */
function WriteTo(p: {
  label: string;
  subject: string;
  intro: string;
  roads: Road[];
  marker: string;
}) {
  const [open, setOpen] = createSignal(false);
  const [copied, setCopied] = createSignal(false);

  const body = () => [p.intro, "", "---", techDetails()].join("\n");
  const mailto = () =>
    `mailto:${BRAND.author.email}?subject=${encodeURIComponent(p.subject)}&body=${encodeURIComponent(body())}`;
  const issue = () =>
    `${BRAND.links.github}/issues/new?title=${encodeURIComponent(p.subject)}&body=${encodeURIComponent(body())}`;

  return (
    <>
      <Show when={!open()}>
        <button
          type="button"
          data-write-open={p.marker}
          onClick={() => setOpen(true)}
          class="flex w-full items-center justify-center rounded-lg border border-emerald-500/60 bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/25"
        >
          {p.label}
        </button>
      </Show>

      <Show when={open()}>
        {/* Centred rather than spread across three columns: the paid-work box offers two roads and the report box three,
            and a two-thirds row with a gap on the right looked like something had failed to load. ALEX saw it. */}
        <div class="flex flex-wrap items-center justify-center gap-2">
          <Show when={p.roads.includes("telegram")}>
            <a
              data-write="telegram"
              href={telegramDeepLink(BRAND.links.telegram)}
              onClick={() => {
                setCopied(copyDetails());
                openTelegram(BRAND.links.telegram);
              }}
              class="flex min-w-20 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-xs text-white hover:bg-gray-600"
            >
              {t("telegram")}
            </a>
          </Show>
          <Show when={p.roads.includes("email")}>
            <a
              data-write="email"
              href={mailto()}
              class="flex min-w-20 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-xs text-white hover:bg-gray-600"
            >
              {t("email")}
            </a>
          </Show>
          <Show when={p.roads.includes("github")}>
            <a
              data-write="github"
              href={issue()}
              target="_blank"
              rel="noreferrer noopener"
              class="flex min-w-20 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-xs text-white hover:bg-gray-600"
            >
              {t("github")}
            </a>
          </Show>
        </div>

        <Show when={copied()}>
          <p class="mt-2 text-center text-xs text-gray-400">{t("copied")}</p>
        </Show>

        {/* The address in full, for the machine where the letter never opens. ALEX met exactly that: the browser came
            up and sat there. A mailto on its own is a promise the desktop cannot always keep, so the address is shown. */}
        <p class="mt-2 text-center text-xs text-gray-500">
          {t("emailFallback")}{" "}
          <a
            href={`mailto:${BRAND.author.email}`}
            class="underline hover:text-gray-300"
          >
            {BRAND.author.email}
          </a>
        </p>
      </Show>
    </>
  );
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

        {/* Whether this copy is the current one is settled by eye, on the site. The app is used on a stage laptop with no
            internet as often as not, and it promises above to send nothing anywhere: a version check is a request
            leaving the machine, however small. One tap, and the answer is on the page — the site carries the version
            and the date of the current release at the top. */}
        <Show when={BRAND.links.site !== ""}>
          <p class="mb-4 text-center">
            <a
              data-check-updates
              href={BRAND.links.site}
              target="_blank"
              rel="noreferrer noopener"
              class="text-xs text-gray-400 underline hover:text-gray-200"
            >
              {t("checkUpdates")}
            </a>
          </p>
        </Show>

        {/* Support sits straight under the author's name, where ALEX asked for it. It used to be one more row in the
            contacts below, where it read as another way to write rather than as what keeps the app free. */}
        <Show when={BRAND.links.donate !== ""}>
          <a
            data-support-project
            href={BRAND.links.donate}
            target="_blank"
            rel="noreferrer noopener"
            class="mb-4 flex items-center justify-center rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            {t("donate")}
          </a>
        </Show>

        {/* The website as its own address rather than as the words "site and manual": the address is what a reader
            recognises, and it is shorter, which is what ALEX asked for. Under it the three marks in one row — a
            full-width row each made a column of four heavy buttons out of a screen that is mostly buttons already, and a
            mark says which one it is faster than a word does. The addresses stay reachable through the labels. */}
        <Show when={hasContacts()}>
          <h3 class="mt-4 mb-2 text-center text-xs font-semibold tracking-wide text-gray-500 uppercase">
            {t("contacts")}
          </h3>
          <Show when={BRAND.links.site !== ""}>
            <a
              data-contact-site
              href={BRAND.links.site}
              target="_blank"
              rel="noreferrer noopener"
              class="mb-2 flex items-center justify-center rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-600"
            >
              {addressOf(BRAND.links.site)}
            </a>
          </Show>
          <div class="mb-4 flex items-center justify-center gap-3">
            <Show when={BRAND.links.telegram !== ""}>
              <a
                data-contact-telegram
                href={telegramDeepLink(BRAND.links.telegram)}
                onClick={() => openTelegram(BRAND.links.telegram)}
                aria-label={t("telegram")}
                title={t("telegram")}
                class="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 text-white hover:bg-gray-600"
              >
                <TelegramIcon class="h-6 w-6" />
              </a>
            </Show>
            <Show when={BRAND.links.github !== ""}>
              <a
                data-contact-github
                href={BRAND.links.github}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={t("github")}
                title={t("github")}
                class="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 text-white hover:bg-gray-600"
              >
                <GitHubIcon class="h-6 w-6" />
              </a>
            </Show>
            <Show when={BRAND.links.email !== ""}>
              <a
                data-contact-email
                href={`mailto:${BRAND.links.email}`}
                aria-label={BRAND.links.email}
                title={BRAND.links.email}
                class="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-600 bg-gray-700 text-white hover:bg-gray-600"
              >
                <MailIcon class="h-6 w-6" />
              </a>
            </Show>
          </div>
        </Show>

        {/* Two reasons to write, each with its own opening line, so the author sees at a glance which of the two arrived.
            The invitation to write appears only when there is somewhere to write: a site link is not a place to send a
            message, so the guard asks for an address rather than for any link at all. */}
        <Show when={canWrite()}>
          <p class="mb-2 text-center text-sm text-gray-200">{t("aboutHint")}</p>
          <div data-report-box class="mb-4">
            <WriteTo
              label={t("reportProblem")}
              subject={t("reportSubject")}
              intro={t("reportIntro")}
              roads={["telegram", "email", "github"]}
              marker="report-problem"
            />
          </div>

          {/* Paid work: the app is free and stays free, and this is what pays for it. ALEX asked for a clear action
              rather than a "write to me as well", so the box carries its own button and its own letter. */}
          <div
            data-custom-work-box
            class="mb-4 rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2"
          >
            <p class="text-center text-sm text-gray-200">{t("customWork")}</p>
            <div class="mt-2">
              <WriteTo
                label={t("customWorkAction")}
                subject={t("customWorkSubject")}
                intro={t("customWorkIntro")}
                roads={["telegram", "email"]}
                marker="custom-work"
              />
            </div>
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
