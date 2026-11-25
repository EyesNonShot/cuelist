import { t } from "../../i18n";

/** The setlist search box: filters as it is typed and clears with one tap, as a setlist is searched on stage. */
export function SearchInput(p: {
  value: string;
  placeholder: string;
  onInput: (value: string) => void;
}) {
  return (
    <div class="relative w-full">
      <input
        type="search"
        inputmode="search"
        autocomplete="off"
        aria-label={p.placeholder}
        placeholder={p.placeholder}
        value={p.value}
        onInput={(event) => p.onInput(event.currentTarget.value)}
        class="search-input w-full rounded-lg border border-gray-600 bg-gray-700 py-2 pr-10 pl-3 text-base text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
      />
      {p.value !== "" && (
        <button
          type="button"
          aria-label={t("searchClear")}
          title={t("searchClear")}
          onClick={() => p.onInput("")}
          class="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-gray-300 hover:bg-gray-600 hover:text-white"
        >
          ✕
        </button>
      )}
    </div>
  );
}
