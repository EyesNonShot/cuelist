# CueList: playback to the artist, the laptop to the sound engineer

[Русская версия](README.ru.md)

Usually the drummer starts the playback from a laptop — which means the laptop running REAPER stands on the stage,
next to the drummer, in the most visible place there is. If something goes wrong, the sound engineer has to walk
across the stage and sort the problem out in front of the audience. And the laptop needs a stand, a small table or
even a chair — on a stage that is cramped enough as it is.

CueList takes the laptop off the stage. Your playback stays at the desk, connected with a short cable, right in front
of the sound engineer, who can quietly fix whatever needs fixing. The artist controls the playback from the stage —
from a phone or a tablet, which take far less room and look far tidier.

## What it gives you

**The laptop leaves the stage.** A short cable to the desk means less interference and noise. The sound engineer sees
the project in front of them and steps in when needed, without walking onto the stage.

**Control from a phone or a tablet.** Three large keys: previous and next song, with play and stop on one key. A jump
to any song with one tap on the setlist. The screen stays awake and everything needed is always in view.

**The programme is prepared in advance.** The setlist is built and edited before the show, so on stage one tap is all
it takes. The order and the list of songs are stored in the REAPER project itself and are saved with it.

**Blocks and timing.** The setlist is divided into parts, each showing its own length, as does the whole show. Handy
for agreeing the programme with a client or an MC and with the DJ. You can always see how much of the show is left.

## What it does

- **Control**: three large keys — previous song, play/stop, next song. Plus a jump to any song with one tap on the
  setlist.
- **Setlist from the project**: every named region is a song. The current one is highlighted and fills up as it
  plays, and the list moves to it by itself when the next song starts.
- **Time left** in the current song, next to its name.
- **Setlist order and skipped songs** are stored in the REAPER project itself, so every device sees the same programme
  and it is saved with the project. The order is built by tapping songs in the editor and fine-tuned with the arrows,
  and a song switched off moves to the bottom of the list. Leaving the editor saves the project, so the programme
  survives a laptop dying mid-show.
- **Setlist editor** — switch "Edit" on and the arrows for the order appear, along with the play/skip boxes, search by
  song name or number with the match highlighted, and "select all" and "reset all". The search box only exists in the
  editor: on the stage screen there is none, so that a forgotten filter cannot hide songs from the artist.
- **The programme is built by tapping**: a song you tap in the editor goes to the **end of the programme**, so the
  order is the order of your taps. Easiest is to start with "reset all" and then tap the songs in the order they will
  be played. Tapping a song again takes it out of the programme — it moves to the bottom with the songs that are not
  played. The arrows are there to fine-tune the order. "Reset all" switches every song off and puts the project's own
  order back — a clean sheet, which is the whole point of starting from it. Both bulk buttons — "select all" and
  "reset all" — mean the whole programme even when a search is on: the search box is a way of looking, not a
  selection.
- **Blocks of the programme**: use the "Block" button to mark the song a part begins with. The list then shows a
  header over it and "End of block" on its last song, and once that song is the one playing, the row under the screen
  says **LAST TRACK** — the break is next. Blocks are called "Block 1", "Block 2" unless you give them a name of their
  own, such as "Second set". They are kept in the REAPER project.
- **Timing**: the setlist header shows how many songs there are and how long they last, and every block header shows
  its own length. It is the sum of the songs with nothing between them, recounted the moment a song is switched on or
  off.
- **Survives a show**: the screen stays awake and a lost connection to REAPER is shown in red. Order and song choice
  are never lost — a command that did not get through is sent again as soon as the connection is back. Presses of play
  and stop, though, live for two seconds: past that the app throws the command away and says "the command did not get
  through, press again", so that a song cannot start half a minute later in the middle of the next one.
- **Installs on a home screen** and then runs without the browser chrome.

## Requirements

| | |
|---|---|
| REAPER | any current version (checked on 7.x), with its web interface enabled |
| Laptop | Windows, macOS or Linux, connected to the desk |
| Phone | iOS or Android, any current browser, on the same Wi-Fi network |
| Project | songs marked as regions (see below) |

## Install

One HTML file, dropped into REAPER's folder. Nothing is installed on the computer or on the phone.

1. Take `cuelist.html` from the [latest release](../../releases/latest) (or build it yourself).
2. Put the file into REAPER's web root: in REAPER **Options → Show REAPER resource path**, folder `reaper_www_root`.
3. Enable the web interface: **Preferences → Control/OSC/web → Add → Web browser interface (HTTP)**, port `8080`.
   Set "Default interface" to `cuelist.html` — the address is then short, with no file name in it.
4. On the phone open `http://<laptop IP>:8080` and add the page to the home screen
   (iOS: Share → Add to Home Screen; Chrome: menu ⋮ → Add to Home screen).

REAPER shows the laptop's IP in the same window where the web interface is switched on.

## REAPER project layout

1. **A song is a region.** Every song is a region from its start to its end, with a name — the name becomes the song
   title in the setlist. Regions must not overlap.
2. **Parts of a song need no markers.** The app works in whole songs: previous and next switch songs. Markers inside a
   region are fine to keep — the app simply does not show them.
3. **Click and playback tracks are ordinary tracks.** The app only drives playback; mixing stays in REAPER, and no
   special tracks, sends or hardware outputs are needed.
4. **Stopping at the end of a song**: turn on *Preferences → Audio → Playback → Stop playback at end of loop if
   repeat is disabled* and keep Repeat off. If Repeat is on, the song will not stop at the end of its region, and the
   app says so on the panel; switch it off in REAPER — the app itself has no repeat control, because a concert has no
   use for one.
5. **The order and the skipped songs are saved for you** — the app writes them into the project when you leave the
   editor. There is no need to save the project separately.

`templates/Playback-Template.RPP` is an example project laid out this way: ten songs of different lengths and colours,
split into two blocks of four and six, with no markers inside the songs. Step-by-step instructions for the sound
engineer are in [docs/MANUAL.md](docs/MANUAL.md) (English) and [docs/MANUAL.ru.md](docs/MANUAL.ru.md) (Russian).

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
npm ci           # dependencies
npm run dev:mock # against the built-in mock REAPER — no REAPER needed
npm run check    # lint and formatting (biome)
npm run test:e2e # end-to-end tests: transport, setlist, search, connection loss, background
npm run build    # dist/cuelist.html as one file
```

How to set it all up, which checks have to pass and how it works inside is in [CONTRIBUTING.md](CONTRIBUTING.md).
Briefly: SolidJS and Vite, built into a single HTML file (`vite-plugin-singlefile`), data from `/_/` requests to
REAPER's built-in web interface.

## Licence and attribution

MIT. Copyright (c) 2026 EyesNonShot — the CueList application: its interface, its documentation and the changes made
to the work it derives from.

CueList grew out of [reaper-remote-bandui](https://github.com/nikarh/reaper-remote-bandui) by Nikolay Arhipov:
Copyright (c) 2023 Nikolay Arhipov, MIT. That notice stays in the code and is stamped into the delivered HTML at build
time, as the licence requires.

The display for the current song is set in [Roboto Mono](https://github.com/googlefonts/roboto-mono)
(Copyright 2015 The Roboto Mono Project Authors), under the SIL Open Font License 1.1. The font is carried inside the
built file as a `data:` URI, so the app still asks nobody but REAPER for anything. The licence text lives in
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

- **Telegram**: [@CueListBot](https://t.me/CueListBot) — a message reaches the author, and the answer comes back into
  the same chat. The quickest of the three.
- **Email**: support@cuelist.ru for problems and bugs, info@cuelist.ru for everything else.
- **GitHub**: issues and feature requests are welcome here.
- **Website**: [www.cuelist.ru](https://www.cuelist.ru) — the manual lives there.
