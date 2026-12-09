// The browser to drive, for the checks and for the screenshots.
//
// Each script used to carry its own copy of this list and take the first path that was not empty. On a Windows machine
// that worked; on the GitHub runner a Windows path was handed to Playwright and the job died with
// "Failed to launch chromium because executable doesn't exist" — in one script after another, because the list was
// written out in three places and only the first one got fixed.
//
// So it lives here once. Every path is checked for real, and when none of them is there this is undefined and Playwright
// is left to find the Chromium it downloaded itself — which is what playwright.config.ts has always done.

import { existsSync } from "node:fs";

const CANDIDATES = [
  process.env.PLAYWRIGHT_CHROMIUM,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];

/** `executablePath` for `chromium.launch`, or undefined to let Playwright choose its own. */
export const executablePath = CANDIDATES.find(
  (path) => path != null && path !== "" && existsSync(path),
);
