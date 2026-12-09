# CueList — run REAPER's playback on stage

[Русская версия](README.ru.md)

A single HTML file that gives a band's drummer a screen to run REAPER's playback: play and stop on one key, previous and
next song, the setlist built from the project's regions, search, songs switched out of the programme and the time left in
the current song. It talks to REAPER's built-in web interface over Wi-Fi — nothing to install on any device. It opens on
a phone, a tablet or a laptop: on iPhone/iPad and Android, and in any desktop browser.

The laptop with REAPER stays next to the sound engineer; the drummer runs the show from the stage.

## What it does

- **Transport**: three large keys — previous song, play and stop on one key (there is no pause: a song either plays to
  its end or starts over), and next song. Plus a jump to any song with one tap on the setlist.
- **Setlist from the project**: every named region is a song. The current one is highlighted and fills up as it
  plays, and the list scrolls to it by itself when the next song starts.
- **Time left** in the current song, next to its name.
- **Setlist order and skipped songs** are stored in the REAPER project itself (`PROJEXTSTATE → BANDUI/regions`), so
  every phone sees the same programme and it is saved with the project. The order is built by tapping songs in the
  editor and fine-tuned with the arrows, and a song switched off drops to the bottom of the list. Leaving the editor
  saves the project, so a laptop dying mid-show does not take the programme with it.
  can be switched off so it drops to the bottom of the list.
- **Setlist editor** — switch "Edit" on and the arrows for the order appear, along with the play/skip boxes, search
  by song name or number with the match highlighted, and "select all" and "reset all". The search box only exists in
  the editor: on the stage screen there is none, so that a forgotten filter cannot hide songs from the drummer.
- **The programme is built by tapping**: in the editor a song you tap goes to the **end of the programme**, so the
  order is the order of your taps. Easiest is to start with "reset all" and then tap the songs in the order they will
  be played. Tapping a song again takes it out of the programme — it drops to the bottom with the songs that are not
  played. The arrows are there to fine-tune the order. "Reset all" switches every song off and puts the project's own
  order back — a clean sheet, which is the whole point of starting from it. Both bulk buttons — "select all" and
  "reset all" — mean the whole programme even when a search is on: the search box is a way of looking, not a selection.
- **Blocks of the programme** (two to four parts of a show): use the "Block" button to mark the song a part begins
  with. The list then shows a header over it and "End of block" on its last song, and once that song is the one playing,
  the row under the screen says **LAST TRACK** — the break is next. Blocks are called "Block 1", "Block 2" unless you
  rename them under the song. They are kept in the REAPER project and travel with it.
- **Timing**: the setlist header shows how many songs there are and how long they last, and every block header shows
  its own length. It is the sum of the songs with nothing between them, recounted the moment a song is switched on or
  off.
- **Survives a show**: the screen stays awake and a lost connection to REAPER is shown in red. Order and song choice are
  never lost — a command that did not get through is sent again as soon as the connection is back. Presses of play and
  stop, though, live for two seconds: past that the app throws the command away and says "the command did not get
  through, press again", so that a song cannot start half a minute later in the middle of the next one.
- **Installs on a phone home screen** and then runs without the browser chrome.

## Requirements

| | |
|---|---|
| REAPER | any current version (checked on 7.x), with its web interface enabled |
| Laptop | Windows, macOS or Linux, connected to the desk |
| Phone | iPhone/iPad or Android with any current browser, on the same Wi-Fi network |
| Project | songs marked as regions (see below) |

## Install

1. Take `cuelist.html` from the [latest release](../../releases/latest) (or build it yourself).
2. Put the file into REAPER's web root: in REAPER **Options → Show REAPER resource path**, folder
   `reaper_www_root`.
3. Enable the web interface: **Preferences → Control/OSC/web → Add → Web browser interface (HTTP)**, port `8080`.
   Setting "Default HTML file" to `cuelist.html` gives a shorter address.
4. On the phone open `http://<laptop IP>:8080/cuelist.html` and add the page to the home screen
   (iOS: Share → Add to Home Screen; Chrome: menu ⋮ → Add to Home screen).

The laptop IP is in `ipconfig` (Windows) or `ifconfig`/`ip addr` (macOS, Linux).

The release also contains `cuelist.webmanifest` and an `icons/` folder for deployments that serve the whole
folder and want a full install with Chrome.

## REAPER project layout

1. **A song is a region.** Every song is a region from its start to its end, with a name — the name becomes the song
   title in the setlist. Regions must not overlap.
2. **Parts of a song need no markers.** The app works in whole songs: previous and next switch songs. Markers inside a
   region are fine to keep — the app simply does not show them.
3. **Click and playback tracks are ordinary tracks.** The app only drives the transport; mixing stays in REAPER, and
   no special tracks, sends or hardware outputs are needed.
4. **Stopping at the end of a song**: turn on *Preferences → Audio → Playback → Stop playback at end of loop if
   repeat is disabled* and keep Repeat off. If Repeat is on, the song will not stop at the end of its region, and the
   app says so on the panel; switch it off in REAPER — the app itself has no repeat control, because a concert has no
   use for one.
5. **The setlist lives in the project** — save the project (Ctrl+S) once the programme is built, and the order and
   the skipped songs stay in the file.

`templates/Playback-Template.RPP` is an example project laid out this way: ten songs of different lengths and colours,
split into two blocks of four and six, with no markers inside the songs. Step-by-step instructions for the sound
engineer are in [docs/MANUAL.md](docs/MANUAL.md) (English) and [docs/MANUAL.ru.md](docs/MANUAL.ru.md) (Russian).

## Compatibility

The order and the skipped songs live in `BANDUI/regions` — the same place
[BandControl](https://github.com/nikarh/reaper-bandcontrol) uses, so a setlist built in one app is read by the other.
Unlike BandControl, this app needs no REAPER extension, no phone app and no Bluetooth: only a browser and Wi-Fi,
which is why it also works on iPhone and iPad.

## Security

**REAPER's web interface has no password.** Anyone on your network can control playback and read the project state.
So:

- use a separate Wi-Fi network or a phone hotspot on stage, with no guests;
- do not connect the laptop with the web interface enabled to open networks;
- switch the web interface off during rehearsals and after the show.

The app itself sends nothing anywhere: every request goes to REAPER on your computer. No analytics, no external
services.

## Development

```sh
npm ci                # dependencies
npm run dev           # against a live REAPER on 127.0.0.1:8080
npm run dev:mock      # against the built-in mock REAPER, no REAPER needed
npm run tsc           # types
npm run check         # lint and formatting (biome)
npm run test:e2e      # 36 end-to-end tests in a browser: transport, setlist, search, connection loss
npm run build         # dist/cuelist.html — one file, plus manifest and icons
npm run check:pwa     # asks Chrome whether the built file can be installed
npm run release:pack  # zip with everything and SHA256SUMS for a release
npm run site          # builds the landing page from brand.json into site/
npm run site:serve    # serves it on http://localhost:4300 for a look
npm run check:site    # serves the landing page and checks its links, images and layout
npm run check:repo    # documentation links, workflow pins, issue forms, the version in the changelog
npm run check:secrets # credentials, keys and personal paths that should not be published
npm run icons         # redraws the icons (needs Python with Pillow)
npm run og            # redraws the preview card for shared links
npm run rename        # renames the product everywhere: npm run rename -- --name "New Name"
npm run screenshots   # takes the screenshots used in the docs
```

How it is put together: SolidJS and Vite, built into a single HTML file (`vite-plugin-singlefile`). Data comes from
`/_/` requests to REAPER's built-in web interface: `TRANSPORT` ten times a second while the app is on screen,
`REGION` and `GET/PROJEXTSTATE` every four seconds; commands are queued, collapsed and retried after a broken
connection for up to two seconds for the transport, and for as long as it takes for the setlist. Text lives in `src/i18n.ts` (Russian and English, chosen by the system language), and the product name,
author and contacts live in `brand.json` — the same file the built HTML, the About dialog and the landing page are
generated from.

## Licence and attribution

MIT. This app is a fork of [reaper-remote-bandui](https://github.com/nikarh/reaper-remote-bandui):
Copyright (c) 2023 Nikolay Arhipov, MIT. That notice has to stay in the code and in the builds — it is stamped into
the delivered HTML at build time.

The display for the current song is set in [Roboto Mono](https://github.com/googlefonts/roboto-mono)
(Copyright 2015 The Roboto Mono Project Authors), under the SIL Open Font License 1.1. The font is carried inside the
built file as a `data:` URI, so the app still asks nobody but REAPER for anything. A monospaced face took the place of
the dot matrix one that stood here before: its dots were crisp, but its letters at sixteen pixels were hard to read
from across a stage. The licence text lives in
[licenses/RobotoMono-OFL.txt](licenses/RobotoMono-OFL.txt) and goes into the release archive.

## Taking part

- [CONTRIBUTING.md](CONTRIBUTING.md) — how to set the project up, the checks that have to pass, and the two rules
  that keep it understandable.
- [SECURITY.md](SECURITY.md) — what to know about REAPER's web interface having no password, and how to report a
  problem privately.
- [CHANGELOG.md](CHANGELOG.md) — what changed in each release.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — the short version: be decent to each other.
- [docs/PUBLISHING.md](docs/PUBLISHING.md) — the step-by-step of putting this online: repository settings, the domain,
  the first release and the announcement (Russian).

## Contacts

- **Telegram**: [@CueListBot](https://t.me/CueListBot) — a message reaches the author, and the answer comes back into the
  same chat. The quickest of the three.
- **Email**: support@cuelist.ru for problems and bugs, info@cuelist.ru for everything else.
- **GitHub**: issues and feature requests are welcome here.
- **Website**: [www.cuelist.ru](https://www.cuelist.ru) — the manual lives there.

All of these are read from `brand.json`, so they appear in the app under "About" and inside the delivered file as well.
