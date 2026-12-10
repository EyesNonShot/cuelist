# Manual for the sound engineer

How to put playback on stage so the drummer runs it from the stage and you keep it from the desk.
Step by step, with what to do when something goes wrong.

The app opens on any device with a browser — a phone, a tablet or a laptop. The steps below are written for the
drummer's phone, but a tablet or a laptop is exactly the same.

## 1. What the REAPER project has to look like

- **Every song is a region** from its start to its end, with a name. The region name is the song title in the app.
  Regions must not overlap.
- **Parts of a song need no markers**: the app works in whole songs, and previous and next switch songs rather than
  walking the markers inside one. The app never asks REAPER about markers inside songs at all: put in as many as you
  like for rehearsals and for work on the playbacks — they change neither the setlist, nor the timing, nor the auto-stop.
- **Click and playback tracks** are ordinary project tracks. The app does not mix: levels, sends and routing stay
  yours.
- **Stopping at the end of a song**: turn on *Preferences → Audio → Playback → Stop playback at end of loop if
  repeat is disabled*. Only with that setting does REAPER stop by itself at the region boundary. Keep Repeat off: with
  it on the song loops for ever, and the app says so in amber on the panel. There is no repeat control in the app —
  switch it off in REAPER.
- **Blocks** live in the project too: `PROJEXTSTATE → BANDUI/blockStarts` says which songs open a block and
  `BANDUI/blockNames` holds their names. The app's editor is where they are set; there is nothing to touch by hand, and
  REAPER neither shows blocks nor needs to know about them.
- **The setlist** (the order and the skipped songs) is written into the project as `PROJEXTSTATE → BANDUI/regions`.
  Leaving the editor saves the project by itself, so it stays in the file. If the project has never been saved, REAPER
  asks for a file name — answer at the laptop. Ctrl+S works too.

`templates/Playback-Template.RPP` is an example project laid out this way: ten songs of different lengths and colours,
split into two blocks of four and six, with no markers inside the songs.

**The example file is read-only**, on purpose. Save the project under a name of your own first: Ctrl+S → "Save as". Until
you do, nothing is saved — not by hand and not by the app: REAPER asks for a file name, and while that window is open
REAPER's web interface does not answer, so the app says there is no connection. Give it a name before you start editing
the setlist. The read-only flag does not survive a zip archive (measured: neither `tar` nor Windows' own extractor
restores it) — if you take the zip, save the project under your own name anyway.

## 2. Once on the laptop

1. **Enable the web interface**: *Preferences → Control/OSC/web → Add → Web browser interface (HTTP)*, port `8080`.
   Clear the ticks from other control surfaces you do not use.
2. **Put the file** `cuelist.html` into REAPER's web root: *Options → Show REAPER resource path*, folder
   `reaper_www_root`.
3. **Make it the default page**: set "Default HTML file" to `cuelist.html` in the web interface settings.
   The address then becomes short: `http://192.168.x.x:8080/`.
4. **Find the laptop's IP**: `ipconfig` (Windows), `ifconfig` or `ip addr` (macOS, Linux). For stability, reserve it
   in the router or set up a hotspot with a fixed address.
5. **Check from the phone**: open the address and you should see the song title, the list and the buttons.

## 3. The network on site

- A separate Wi-Fi network or a hotspot from the laptop — **no guests and no internet**, only the laptop and the
  drummer's phone. This is not a precaution for its own sake: REAPER's web interface has no password, so anybody on
  that network could control your project.
- Turn off mobile data and "smart" switching to it on the phone (iOS: *Settings → Cellular → Wi-Fi Assist*;
  Android: "Switch to mobile data"), otherwise the phone may leave for the internet and lose REAPER.
- Turn off the phone's screen timeout if it gets in the way, although the app keeps the screen awake while it is
  open.
- 2.4 GHz reaches further through walls, 5 GHz is faster and less crowded. On stage either is enough: the app's
  traffic is a few kilobytes per second.

## 4. Five minutes before the show

1. Open `http://<IP>:8080/cuelist.html` on the drummer's phone and add the page to the home screen:
   iOS — Share → Add to Home Screen; Android — menu ⋮ → Add to Home screen. After that it starts like a normal app,
   without the address bar.
2. Tap **Edit** in the app and build the programme **by tapping the songs in the order you want them**: "reset all"
   first switches every song off, puts the project's own order back and clears the blocks, and after that each song you
   tap joins the end of the programme. Tapping a song again takes it out of the programme, and the arrows fine-tune the
   order. The search
   box by name or number appears with the editor; switch the editor off and it goes away, along with any filter, so
   that no song can hide on stage. The search box is only a way of looking: "select all" and "reset all" mean the whole
   programme, whatever is typed in it. A block is marked with the "Block" button beside a song: a header appears above
   it, and the name of the block is typed there, in the header.
3. If the show has parts, mark the song each one begins with using the **Block** button. The list then shows a header
   over that song and "End of block" on the last song of the block; the name (Block 1 by default) is typed right under
   the song. The same headers say how long it all runs: the setlist header reads "12 songs · 34:20" and every block
   carries its own time.
4. Leave the editor — **the project saves itself**: the order, the skipped songs and the blocks stay in the file. If
   the project has never been saved, REAPER asks for a file name — answer at the laptop. Ctrl+S works too.
5. Run the first song: press play on the phone, check that sound comes out and that REAPER stops at the end of the
   song.
6. Look at the connection indicator under the screen, on its centre line — it should be green.

## 5. On stage

- **Play / Stop** is one big key in the middle. While a song plays it is red and stops it; when stopped it is green and
  starts the current song **from its beginning**. **Previous** and **next** on the edges switch songs: they put the
  cursor at the start of a song without starting it — the start is always yours to press.
- **Blocks of the show** appear as headers in the list, the last song of a block is marked "End of block" (while it is
  not the one playing), and once it starts it reads **LAST TRACK** under the screen — the break is next. A header is
  only a signpost: tapping it does nothing.
- If a press does not get through within two seconds (Wi-Fi gone, REAPER busy), the app throws the command away and
  says "the command did not get through, press again": better not to play than to play in the middle of the next song.
  Order and song choice are never lost that way — they go out as soon as the connection is back.
- Tapping a song in the setlist jumps to its start at once. Playing after that is optional: you can set the cursor
  in advance.
- The current song and the time left are above the list, visible without scrolling.
- **The row under the screen** reports the state of things and what REAPER itself is doing. In the middle, the
  connection: a green dot and `online`, a red one and `offline` when REAPER does not answer. On the left, **LAST TRACK**
  when the song is the last of its block. On the right, the repeat mark when Repeat is on in REAPER, and a red
  **SOLO ON** when any track is soloed. Red here means "it has already happened" (a solo has silenced the sound), amber
  means "it may happen" (repeat will not let the song stop, the block ends with this song). None of these are buttons;
  there is nothing to press.
- **Previous** and **next** fade out at the ends of the programme: nothing to go back to from the first song, nothing
  to go on to from the last. With no song chosen the screen says "No song selected" — tap a song in the setlist.
- Everything pressed on the phone is visible in REAPER and on another phone too: REAPER itself is the source of
  truth.

## 6. When something goes wrong

| Symptom | What to do |
|---|---|
| Red `offline` under the screen | Check the phone's Wi-Fi and that REAPER is running. The app reconnects by itself; no need to reload the page. |
| Red "SOLO ON" under the screen | A track is soloed in REAPER, and that silences the rest of the playback. Switch the solo off in REAPER and the words go away. |
| "The command did not get through, press again" | The press did not reach REAPER within two seconds and the app threw it away. Check the connection and press again. Order and song choice are not lost that way. |
| Buttons respond but nothing plays | Check that a song is selected (its name is above the list) and that the cursor is inside the song: tap the song in the setlist. |
| The song finished and did not stop | Turn on *Stop playback at end of loop if repeat is disabled* and switch Repeat off. |
| No songs in the app | The project has no named regions: songs have to be regions with names. |
| The order broke, songs disappeared from the list | Someone switched them off in the editor. Tap Edit → Select all. |
| The list does not follow edits made in REAPER | The app re-reads the regions every four seconds; wait a moment or reload the page. |
| The phone shows an old version of the app | Reload the page with a cache refresh (or close and open the installed app again). |
| You found a bug, or something is missing | About → **"Report a problem"**: a choice opens — Telegram, email or GitHub. The letter and the GitHub issue already carry the version, the build, the browser and the screen size — you only describe what happened. The app sends nothing by itself. |

## 7. Updating the app

Replace `cuelist.html` in REAPER's web root with the new file — nothing else to do. Projects and setlists are
untouched. To go back to an earlier version, keep the old file under another name: REAPER serves both.

## 8. What the app does not do

- It does not mix: it is not a desk and not personal in-ear mixes. Mixing stays in REAPER or on the console.
- It does not record and does not delete: the only thing it changes in the project is the order of the songs, the
  skipped songs and the block marks, plus the cursor position and the transport.
- It does not keep anything on the internet: the phone and REAPER talk to each other inside your network.

## 9. Where to write

- **Telegram**: [@CueListBot](https://t.me/CueListBot) — a message reaches the author and the answer comes back into
  the same chat. The quickest of the three.
- **Email**: support@cuelist.ru for problems and bugs, info@cuelist.ru for everything else.
- **GitHub**: [github.com/EyesNonShot/cuelist](https://github.com/EyesNonShot/cuelist) — source code and feature
  requests.

All of these are also in the app itself: About → Contacts.
