# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [semantic versioning](https://semver.org/).

This is a fork of [reaper-remote-bandui](https://github.com/nikarh/reaper-remote-bandui) (Copyright (c) 2023
Nikolay Arhipov, MIT), cut down to playback control for live shows. Changes made upstream after the fork point are
not tracked here.

## [3.2.4] — 2026-12-21

### Fixed

- The screen went to sleep while the app was open. The browser hands the wake lock back on its own — on low battery
  and in power saving mode — and the app never asked for it again: the only retry hung on the page becoming visible,
  which never happens when the lock is taken away while the page stays in front. It is now asked for again after every
  release, backing off while the answer stays no, and again when the window comes back into focus. The API is
  supported everywhere it is needed — Chrome 84, Safari on iOS 16.4 and later — and the comment claiming otherwise on
  iOS was three years out of date.
- The zip in the GitHub release and the zip on the site were different files. The archive was built by `tar`, which
  writes whatever the machine thinks: the owner, the permission bits, the moment each file was copied, and the order
  the directory listing came back in. It is now written by `scripts/zip.mjs`, where every one of those is decided in
  code, so the same commit packs into the same bytes on Windows and in CI. Entries are stored rather than deflated:
  deflate output depends on the zlib that happens to be linked in, and an archive that is the same everywhere is worth
  more than one half the size.

## [3.2.3] — 2026-12-21

Found on two live shows, all of it on a phone.

### Fixed

- The search box showed two crosses side by side: the browser draws a clear button inside a `type="search"` field, and
  the app drew one of its own beside it. The browser's is gone, the app's stays — it looks the same in every browser.
- Opening the app on a phone dropped the setlist halfway down the programme, at whatever song the transport happened to
  be sitting in. The list scrolls to the current song when playback moves on to it, which is what it is for, and it did
  the same on the very first report from REAPER. It now only scrolls when the song actually changes.
- The version and the date of the release stood only in the download section at the bottom of the landing page. They
  now stand under the buttons at the top, where somebody checking whether their copy is the current one will see them.

### Changed

- The transport steps aside while the setlist editor is open, and the room it took goes to the list. With the keyboard
  up a phone has none to spare, and the programme is not rearranged with the transport in reach. The display stays: it
  still says which song the transport is sitting in.
- About carries a link to the site for checking whether a newer release is out. The checking is done by eye rather than
  by the app: it promises above to send nothing anywhere, and it runs on a stage laptop with no internet as often as
  not. The landing page now answers the question in one glance.

## [3.2.2] — 2026-12-10

### Fixed

- The install instructions named a field in REAPER's web interface settings that does not exist — "Default HTML file"
  where REAPER says "Default interface" — and sent the reader hunting for the laptop's address with `ipconfig`, when
  REAPER shows the address itself. Both are gone from the landing page, both manuals and both READMEs.
- The landing page's first step said "download the file" without naming it or linking to it, and the address in the
  instructions carried a slash after the port that nobody needs.
- The landing page had no icon and nothing at the top of it. There is now a bar that stays in place while the page
  scrolls, with the app's own icon, the name, and links to the download, the donate page and Telegram.
- Styles and screenshots carry the version in their address, so a release cannot leave a visitor looking at the
  previous version's pictures out of their browser cache.

## [3.2.1] — 2026-12-10

### Fixed

- The prose overhaul of 3.2.0 left ten contradictions behind, all fixed here: the landing page sold "parts marked by
  markers" as part of paid work although the app never asks REAPER for markers; `SECURITY.md` described reading marker
  names the app has not read since markers were dropped; both manuals and `SECURITY.md` listed what the app writes into
  the project and left out the block marks; the announcement drafts promised that presses are never lost where play and
  stop are thrown away after two seconds; `CONTRIBUTING.md` pointed contributors at a script that does not exist and
  counted 36 tests where there are 98; and this file claimed the device wording had reached places it never did.
- The build now stamps the CueList copyright next to the upstream notice, and the landing page names its author.
  `check:site` fails if either goes missing.
- The screenshots were taken again, so the About screen in them shows the current wording.

## [3.2.0] — 2026-12-09

### Changed

- The About screen, rebuilt in the order ALEX set out: the author's name, then "Support the author" straight under it, then
  the contacts, and only then the two reasons to write. Support used to be one more row among the contacts, where it read
  as another way to write rather than as what keeps the app free.
- Reporting a problem offers three roads instead of one letter — Telegram, email or GitHub — opened by a button rather than
  jumped into. A single mailto was a promise a desktop with no mail program cannot keep: ALEX pressed it there and the
  browser came up and sat there doing nothing. The address is now shown in full under the three, and Telegram copies the
  version, the browser and the screen size into the clipboard, since a report without them is one the author has to write
  back about.
- Telegram is opened through its own scheme (`tg://`) rather than through a universal link, which on ALEX's phone landed in
  a browser tab on the t.me page. Where no app takes it, the ordinary link is followed a moment later, so nothing breaks
  on a desktop.
- The contacts are one row of marks — Telegram, GitHub and an envelope — instead of four full-width rows, and the website
  is shown as its own address rather than as the words "site and manual". A column of four heavy buttons on a screen that
  is mostly buttons read as a wall.
- Two addresses, both from `brand.json`: `info@cuelist.ru` is the public contact in the app and on the landing page, while
  letters about problems and about paid work still go to `support@cuelist.ru`.
- The app says out loud that it opens on a phone, a tablet or a laptop. ALEX asked for that everywhere, and it is now in
  the manual, in the requirements table of both READMEs, in the announcement drafts and in the repository description.
- GitHub is called GitHub in the app and on the landing page. "Source code and feature requests" was a description where a
  name was wanted.

## [3.1.1] — 2026-12-09

### Added

- The About screen now carries the two public ways to reach the project: the Telegram bot, which passes a message to the
  author and brings the answer back into the same chat, and the repository the work lives in. Both come from `brand.json`
  like the site and the donation row, so the landing page and the app cannot drift apart. The end-to-end test asks for
  each by the exact address out of that file: a prefix would have matched two GitHub links, the author's profile and the
  repository, and matching both is a question Playwright refuses to answer — which is how the first version of the test
  failed.

### Fixed

- The landing builder clears the release archives of earlier versions before it writes the current one. They are written
  there and nowhere else, and nothing links to them: 3.0.0 and 3.1.0 were still downloadable next to 3.1.1.

## [3.1.0] — 2026-12-09

### Added

- "Support the author" in the About screen, opening the author's Boosty page. It leads the list of ways to reach the
  project and is the only coloured row in that list, in the app's own amber — the colour the repeat marker uses — rather
  than in a third party's brand colour, which would fight the green of the report button just above. Every row in that
  list is centred now, so the screen reads as one column of buttons rather than as two columns of two kinds.
- Paid work stated as such, with its own button, in ALEX's own words: a REAPER project built around your band, the app
  changed for the way you work, your own branding on it, your crew taught to run it. The box used to end with "write to
  me as well", which said neither what was on offer nor where to write; the button now opens a letter of its own with its
  own subject, so the author sees at a glance whether this is a bug report or a request for work.
- "Report a problem" in the About screen: one tap opens a letter to the project's address with the version, the build,
  the system, the browser and the screen size already written in, so a report arrives useful without the reader having to
  look anything up. The system and the browser are read out of the user agent rather than pasted whole: the rest of that
  string is a museum of compatibility relics, and a full one is a fingerprint of the reader's device. The app itself
  still sends nothing — the message leaves from their own mail program.
- The About screen: the app's own mark at the top — the same dark square, play triangle and progress bar the phone
  shows — the line under the name now following the reader's language like everything else on that screen, the
  invitation to write shown only when there is an address to write to, the author's name leading to the profile he
  publishes under, and the licence block turned round: the copyright line is the author's, and the project this one
  derives from is named as what it is, a part of the work.
- Blocks of the programme. A song in the editor can be marked as the beginning of a block: the list then shows a
  header over it and "End of block" on the last song of the block, and once that song is the one playing, the row under
  the screen says LAST TRACK — the break is next. The header does nothing when tapped — it is a signpost, not a control.
  Blocks are called "Block 1", "Block 2" until renamed, and the name is typed in the header itself — above the song
  that opens the block, where the header stands on stage; under the song it read as part of the song. They are stored
  in the REAPER project
  (`BANDUI/blockStarts`, `BANDUI/blockNames`), so they travel with it. Switching off the song that opens a block hands
  the block, and its name, to the next song played.
- Timing in the headers: the setlist header shows the number of songs and their total length, and every block header
  shows the length of its own songs. Reckoned as the sum of the songs with nothing between them, and recounted as soon
  as a song is switched on or off.
- Leaving the editor saves the project in REAPER (its own "save project", command 40026). The order, the skipped songs
  and the blocks live in the project's state, and that state only reaches the .RPP when the project is saved: a laptop
  that dies before the next save would have taken the evening's programme with it. Coming straight back into the editor
  cancels the write, so flipping out for a look at the stage list costs nothing.
- The example project ships read-only in the folder build, so that opening it and saving does not overwrite the example:
  REAPER asks for a name of your own instead. The flag is set by the release packer, not on the repository file, because
  the template generator rewrites that one — and the generator clears the flag while it works. It does not survive a zip
  archive: neither bsdtar nor Windows' own extractor restores the attribute, which was measured rather than assumed, and
  that is why both manuals tell people to save the project under their own name before they start.
- Markers inside songs are ignored by design, and a test holds that: the app asks REAPER about the transport, the
  regions and the setlist stored in the project, and never about markers. Somebody marking up a song for rehearsals, or
  adding markers to work on the playbacks, cannot disturb the setlist, the timing or the auto-stop.
- The example project that ships with the app is now ten songs of different lengths and colours, split into two blocks
  of four and six, with no markers inside the songs. It is meant to be opened once to see what a laid-out project looks
  like: the setlist header reads "10 songs · 35:10", and the two blocks come out at 12:40 and 22:30.

### Changed

- The top row carries the product name and About, and nothing else. The state of the show moved under the screen: the
  connection on the centre line, with what REAPER is doing to it pushed to the edges — the words LAST TRACK at the left
  of the row, and SOLO ON in red at the right with the repeat mark beside it, since a soloed track is not a warning
  about what may happen but the sound already gone. The words are the same in both locales, like online and offline
  beside them, and each side takes an equal share of the row so the state keeps the centre line. The block's own name
  is not repeated there: it stands in the setlist, and the list is scrolled to the song being played.
- The connection indicator says "online" and "offline" — two words, the same in both locales, rather than a sentence
  about REAPER: this is a status read at a glance from across a stage, where the state of a thing registers faster than
  prose about it. It names the state in both directions, with the dot only for the colour, and it sits under the screen
  on its centre line. The longer explanation stays in the hint under the panel, centred with it.
  The product name left the indicator: standing beside the status it read as part of it — "offline CueList" — and the
  screen the drummer works on is for the song.
- The little screen with the song and the time: taller than it was at the start, the two lines torn apart rather than
  stacked as one sentence, and the time a size below the name — twenty-two pixels against twenty-eight — with both lines
  bold, since a glowing line on dark glass reads thinner than it is. The face is Roboto Mono, a monospaced face with
  Cyrillic carried inside the file; it replaced a dot matrix face whose dots were crisp but whose letters were hard to
  read. Each line stays on one line and a longer name ends in an ellipsis: this is a screen read at a glance, not a
  screen to read a paragraph on. Word spacing is pulled in by a sixth of the size, because a monospaced space is a full
  character wide — measured at twenty-four pixels against a twenty-four pixel letter, which is what made the gaps
  between words look enormous. The panel is no taller for the larger letters: the room came out of its padding.
- Pressing play no longer re-sends the time selection and the cursor when the song is already prepared. Choosing a song
  sets the selection to it and puts the cursor at its beginning; as long as that still holds, the press sends a plain
  play. The two extra commands only go out when the cursor has been moved elsewhere in REAPER, or when the app cannot
  be sure the project is the one it prepared — after a connection loss, for instance. Setting the selection is not
  optional, though: REAPER stops the song at the end of the region only because the selection is the song.
- In the setlist editor a song now joins the programme at its **end**, so the order is the order the songs were tapped
  in — start with "reset all" and tap them in the order they will be played. Before, a song switched back on kept the
  place it happened to have in the list, and the rows seemed to jump around while the drummer was choosing.
- The search box moved into the setlist editor. On stage there is nothing to search, and a filter left over from
  editing would quietly hide songs from the drummer — switching the editor off now clears it and shows the whole
  programme again.
- Transport commands now have a shelf life of two seconds. A press of play or stop that has not reached REAPER within
  that time is thrown away and the app says "the command did not get through, press again", because a song starting
  half a minute later, in the middle of the next one, is worse on stage than a song that does not start. Choosing a
  song and storing the setlist are idempotent and still wait for the connection as long as it takes.
- The transport is three keys meant for the stage: previous song, one play/stop key, next song. There is no pause —
  a song either plays to its end or is stopped and started over — and previous/next move between songs instead of
  walking the markers inside one.
- Pressing play always starts the current song from its beginning: the app puts the cursor at the song and selects it
  as the time selection, which is also what makes REAPER stop at the song's end by itself.
- Stopping leaves the cursor at the start of the song, because REAPER's own stop returns it to wherever playback
  started, which can be the middle of a song.
- The transport keys are glass blocks again, with a visible edge, a highlight along the top, a shadow underneath and a
  press that sinks them, instead of flat icons with a label.
- The current song sits on a small LCD: a recessed dark panel with green glowing text, centred, the name on one line
  with an ellipsis when it is longer than the screen and the time torn away below it. The face is Roboto Mono, a
  monospaced face with Cyrillic, carried inside the built file as a `data:` URI, set bold — a glowing line on dark glass
  reads thinner than it is — with the word gap pulled in by a sixth of the size. The time is set at twenty-two pixels
  against the name's twenty-eight, on a panel that is no taller than it was: the room came out of its padding. It took
  the place of
  a dot matrix face, which was chosen so its dots would land on whole device pixels: the dots were crisp and the
  letters were hard to read, which is the wrong way round for a screen somebody reads from across a stage. While
  playing the second line shows the time left behind a minus; stopped, the length of the song, so the panel does not
  jump when the transport starts. The song's own colour is no longer painted behind its name — on a display everything
  is the same green.
- The transport keys are whole numbers of pixels (88 and 120 px, 96 and 128 px from 400 px wide, 80 and 112 px on a
  narrow phone), for tidiness rather than for the dot grid they once had to match on the display.

### Removed

- The repeat control. A concert has no use for one: a song either plays to its end or is stopped. The panel still says
  when REAPER has repeat switched on, because then the song will not stop by itself, but the app no longer offers to
  change it and no longer sends the command at all.
- Markers: no ticks in the setlist, no current part above it, and REAPER is no longer asked for them at all
  (`REGION;MARKER` became `REGION`).

### Fixed

- In the editor every song card is one size and the block button stands in one place. A long name used to stretch its
  card — a flex item will not shrink below its content unless it is told it may, and a name kept to one line is one
  unbreakable run — so the row ran past the edge of the screen, the block button travelled with it, and the reorder
  arrows were squeezed by ten pixels each on the way. The tick that marks a chosen song keeps a column of its own on
  the right, and the name ends before it: the card reserves the strip the tick stands in, so no title of any length can
  reach it, and every row's tick stands directly above the next one.
- "Reset all" now means what it says: it switches every song off **and** puts the setlist back in the order the project
  came in. It used to leave the arrangement alone, so the next programme began from whatever order happened to be there
  instead of a clean sheet. It clears the blocks as well: a clean sheet has no blocks, and leaving them behind started
  the next programme from somebody else's breaks. The bulk buttons — "select all" and "reset all" — always mean the
  whole programme, search or
  not: the search box is a way of looking at the setlist, not a selection, and a rule that changes with what is typed
  in a box is a rule nobody can remember.
- Switching a song off in the editor no longer reorders the songs that were left alone. The setlist metadata was read
  back with `Object.values`, which hands entries out in ascending region id order rather than the order they were
  written in, so taking one song out of the programme renumbered all the others by id. The editor now sorts by the
  stored index before renumbering.
- The CSS layer order is now declared before any stylesheet loads. A component stylesheet was bundled ahead of the
  entry one, which put Tailwind's preflight after our component classes — and the preflight resets borders, corners
  and button backgrounds, so every custom class silently lost its edges and the interface rendered as if it had no
  styling at all.
- The screenshot script still pressed the old play/pause and stop buttons, which no longer exist.

## [3.0.0] — 2026-11-25

The first release of this line: a playback-only app for the stage, built on the upstream project.

### Added

- Four large transport buttons — previous part, play/pause, stop, next part — that never scroll away, with the
  current song, its marker and the time left above the setlist.
- The setlist is built from the project's regions: tap a song to jump to it, the current one fills up as it plays
  and the list scrolls to it by itself.
- Setlist order and skipped songs are stored in the project (`PROJEXTSTATE → BANDUI/regions`), the same key
  BandControl uses, so both apps read each other's setlists.
- Search by song name or number with the match highlighted, plus "select all" and "reset all" for building a
  programme in a few taps.
- A connection indicator that turns red when REAPER stops answering, with what to check, and recovers on its own.
- Commands that did not get through stay queued and are sent again, so a tap made during a network hiccup is not
  lost; requests are aborted after a couple of seconds and never cached.
- The screen is kept awake while the app is open, and polling stops while the app is in the background, which is
  what used to drain the battery between songs.
- Installable on a phone home screen: an inlined web app manifest with 192 and 512 px icons, an Apple touch icon
  and safe-area padding, so iPhone and iPad work as well as Android.
- An "About" dialog with the version, the licence and the author's contacts.
- Documentation: a manual for the sound engineer in Russian and English, an example REAPER project generated by
  REAPER itself, ready-made posts for the launch, and a landing page generated from `brand.json`.
- Tooling: end-to-end tests against a built-in mock REAPER, an installability check that asks Chrome itself, a
  release packer with `SHA256SUMS`, and `npm run rename` for renaming the product everywhere at once.

### Changed

- The app talks to REAPER's built-in web interface directly: `TRANSPORT` ten times a second while it is on
  screen, `REGION;MARKER` and `GET/PROJEXTSTATE` every four seconds. The old builds polled the tracks as well.

### Removed

- The mixer: sends, faders, output selection and the bottom navigation are gone, along with the track polling
  they needed. This app is not a desk.
- Record and repeat controls: both are a risk on stage more than a feature.
- The scripts that used to be appended to the built file to rewrite the DOM, and the duplicated functions they
  carried.

### Fixed

- The polling loop no longer stops for good after a failed request, which used to freeze the app until the page
  was reloaded.
- A command that failed to send is no longer dropped from the queue.
- Reordering or skipping a song while a search filter is active no longer loses the order and the skipped state of
  the songs the filter hides.
- Region names are inserted as text rather than through `innerHTML`, which closes a script injection through a
  project's region names.

[Unreleased]: ../../compare/v3.0.0...HEAD
[3.0.0]: ../../releases/tag/v3.0.0
