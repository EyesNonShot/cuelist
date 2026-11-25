import { For, onCleanup, onMount, Show } from "solid-js";
import { BRAND } from "../../brand";
import { t } from "../../i18n";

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
        <div class="mb-1 flex items-baseline justify-between gap-3">
          <h2 class="text-lg font-semibold text-white">{BRAND.name}</h2>
          <button
            type="button"
            onClick={p.onClose}
            class="rounded-md px-2 py-1 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            {t("close")}
          </button>
        </div>

        <p class="mb-3 text-sm text-gray-400">{BRAND.description}</p>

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
              {BRAND.author.name}
              {BRAND.author.role !== "" && ` — ${BRAND.author.role}`}
            </dd>
          </div>
        </dl>

        <p class="mb-2 text-sm text-gray-200">{t("aboutHint")}</p>

        <Show when={links().length > 0}>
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

        <div class="border-t border-gray-700 pt-3 text-xs text-gray-500">
          <p>
            {t("licence")}: {BRAND.upstream.licence}
          </p>
          <p>
            {t("basedOn")}{" "}
            <a
              href={BRAND.upstream.url}
              target="_blank"
              rel="noreferrer noopener"
              class="underline hover:text-gray-300"
            >
              {BRAND.upstream.name}
            </a>
            , {BRAND.upstream.copyright}
          </p>
        </div>
      </div>
    </div>
  );
}
