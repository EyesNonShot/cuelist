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
  const { site, telegram, github, donate } = BRAND.links;

  if (site !== "") links.push({ label: t("site"), href: site });
  if (telegram !== "") links.push({ label: t("telegram"), href: telegram });
  if (BRAND.author.email !== "")
    links.push({ label: t("email"), href: `mailto:${BRAND.author.email}` });
  if (github !== "") links.push({ label: t("github"), href: github });
  if (donate !== "") links.push({ label: t("donate"), href: donate });

  return links;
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
        class="relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-gray-700 bg-gray-800 p-4 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={t("about")}
      >
        {/* The mark the app wears on the phone, then the name and the one line that says what it is. The tagline comes
            from the dictionary, not from brand.json: ALEX asked for every word on this screen to follow the reader's
            language, and a single-language line in a bilingual screen was the one thing that did not. */}
        <div class="mb-3 flex items-start gap-3">
          <Logo class="h-12 w-12 shrink-0" />
          <div class="min-w-0 flex-1">
            <h2 class="truncate text-lg font-semibold text-white">
              {BRAND.name}
            </h2>
            <p class="text-sm text-gray-400">{t("tagline")}</p>
          </div>
          <button
            type="button"
            onClick={p.onClose}
            class="shrink-0 rounded-md px-2 py-1 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            {t("close")}
          </button>
        </div>

        <dl class="mb-4 space-y-1 text-sm text-gray-300">
          <div class="flex justify-between gap-3">
            <dt class="text-gray-500">{t("version")}</dt>
            <dd class="font-mono">
              {BRAND.version}
              <span class="text-gray-500"> · {BRAND.build}</span>
            </dd>
          </div>
          <div class="flex justify-between gap-3">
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

        {/* The invitation to write appears only when there is somewhere to write: a screen that asks for a message and
            offers no address is a dead end, and ALEX spotted exactly that. */}
        <Show when={links().length > 0}>
          <p class="mb-2 text-sm text-gray-200">{t("aboutHint")}</p>

          <h3 class="mt-4 mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
            {t("contacts")}
          </h3>
          <div class="mb-4 flex flex-col gap-2">
            <For each={links()}>
              {(link) => (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  class="rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white hover:bg-gray-600"
                >
                  {link.label}
                </a>
              )}
            </For>
          </div>
        </Show>

        <Show when={links().length > 0}>
          <p class="mb-4 rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2 text-sm text-gray-200">
            {t("customWork")}
          </p>
        </Show>

        <p class="mt-4 mb-4 text-xs text-gray-500">{t("privacy")}</p>

        {/* His own line first, and the upstream as what it is: a part of this work. MIT asks for the original notice to
            be kept, not for it to be the headline — the old wording read as if the app were somebody else's. */}
        <div class="border-t border-gray-700 pt-3 text-xs text-gray-500">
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
