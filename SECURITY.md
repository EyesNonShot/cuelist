# Security

## The one thing to know: REAPER's web interface has no password

This app does not add authentication, because it cannot: it talks to REAPER's own built-in web interface over
HTTP, and that interface has no login. Whoever can reach port `8080` on the machine running REAPER can control
the transport, read the project state and call REAPER actions.

That is a property of REAPER, not of this app, and it is the reason the manual tells you to run the show on your
own network. In practice:

- use a separate Wi-Fi network or a phone hotspot for the stage, with no guests;
- never forward port `8080` to the internet and never run the web interface on a public network;
- switch the web interface off in REAPER when you are not playing;
- remember that the same port is what any other REAPER web app on the network would use.

## What the app itself does and does not do

- It sends **nothing** anywhere except to REAPER on your own computer: no analytics, no telemetry, no external
  services, no cookies, no local storage.
- It does **not** write files, does **not** record and does **not** delete anything. The only project state it
  changes is the setlist order and the skipped songs in `PROJEXTSTATE → BANDUI/regions`, plus the cursor position
  and the transport.
- It reads region and marker names out of your project and shows them. They are inserted as text, never as HTML.

## Reporting a vulnerability

Please use GitHub's private reporting: **Security → Report a vulnerability** on the repository. If you would
rather write an email, the address is in `brand.json` (and in the app under "About").

Useful reports include the app version (About dialog), the REAPER version, the phone and browser, and what you
did to trigger it. Please give me a reasonable amount of time to fix the issue before writing about it in public.

## What is in scope

- The app's own code: the single HTML file, the build scripts, the landing page.
- Anything that lets one page or one device affect another, or that leaks what is in the project.

## What is out of scope

- REAPER itself, and the fact that its web interface has no authentication.
- A network that lets strangers reach the machine running REAPER. That is the deployment's job to prevent, and
  the manual says how.
- Denial of service by someone who already has control of your network.

## Supported versions

Only the latest release. The app is a single file, so updating means replacing it.
