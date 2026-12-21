# Contributing

Thanks for wanting to help. This is a small project with a narrow purpose — running REAPER's playback from a
phone on stage — so the most useful contributions are bug reports from real shows, translations and small,
focused changes.

## Setting up

```sh
npm ci                 # Node 24 or newer
npm run dev:mock       # develops against the built-in mock REAPER: no REAPER needed
npm run dev            # or against a live REAPER on 127.0.0.1:8080
```

`npm run dev:mock` is the fastest way in: it serves the app and answers every `/_/` request itself
(`mock/reaper.ts`), with eighteen example songs, so you can try the transport, the setlist and the search without
touching REAPER.

To try it on a phone, `npm run dev:mock` prints the address it listens on and binds to the whole network.

## Checks that have to pass

```sh
npm run check        # biome: lint and formatting
npm run tsc          # types
npm run test:e2e     # 102 end-to-end tests against the mock REAPER, desktop and phone viewports
npm run build        # the single file
npm run check:pwa    # asks Chrome whether the built file can be installed
npm run site         # the landing page from brand.json
npm run check:site   # loads the landing page and checks its links, images and layout
npm run check:repo   # documentation links, workflow pins, issue forms, the version in the changelog
```

All of them run in CI. If a browser is already installed, point the tests at it instead of downloading Chromium:
`PLAYWRIGHT_CHROMIUM="C:\Program Files\Google\Chrome\Application\chrome.exe" npm run test:e2e`.

## How the code is arranged

```
src/Data/ClientLoop.tsx    talks to REAPER: the request loop, the command queue, retries, connection state
src/Data/ResponseParser    the tab separated replies REAPER sends
src/Data/Context.tsx       the reactive state the UI reads
src/Data/Selectors.tsx     what is playing, what comes next, the time left
src/Components/Control/    the transport and the setlist
src/i18n.ts                every user-visible string, Russian and English
brand.json                 product name, author, contacts, licence attribution
```

Two rules that keep the project understandable:

- **No DOM poking.** Everything on screen is rendered from state with SolidJS. No `querySelector`, no
  `innerHTML`, no timers that rewrite the page behind the framework's back.
- **No hardcoded names.** The product name, the file name and the contacts come from `brand.json`; the build, the
  landing page, the manifest, the release archive and the preview card are all generated from it.
  `npm run rename -- --name "New Name"` renames everything at once.

## Style

- Formatting and linting are handled by biome: run `npm run fix` before committing.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `perf:`,
  `docs:`, `chore:`.
- Comments explain *why*, in full sentences. The code already says what it does.
- Tests are written as behaviour: what a drummer does and what has to happen. The connection tests are a good
  example — they take the network away and see whether the app survives it.

## Translations

All strings live in `src/i18n.ts`. Russian and English are both there, and TypeScript will not let you add a key
to one language without adding it to the other. Adding a language is welcome: add the dictionary next to the two
existing ones and pick it in `detectLang()`.

## What not to touch

- `dist/` is generated: never edit the built HTML by hand, changes belong in `src/`.
- The upstream notice must stay. This project is a fork of
  [reaper-remote-bandui](https://github.com/nikarh/reaper-remote-bandui), Copyright (c) 2023 Nikolay Arhipov,
  MIT, and the attribution is stamped into the built file. A change that removes it cannot be accepted.
- `mock/reaper.ts` is a fixture: if you change what the app expects from REAPER, update the mock as well, since
  the end-to-end tests run against it.

## Pull requests

Small and focused beats large and clever. In the description, say what a user would notice and how you checked
it. If it changes behaviour, add or update an end-to-end test. Keep the diff away from unrelated files.
