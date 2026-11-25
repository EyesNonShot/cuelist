// Takes the screenshots used in the manual and on the landing page, from the app running against the mock REAPER.
//
//   npm run dev:mock          # in one terminal, then
//   node scripts/screenshot.mjs
//
// SCREENSHOT_URL points at another instance (the default is the mock on 3100 used by the tests) and
// PLAYWRIGHT_CHROMIUM at the browser to drive.

import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const url = process.env.SCREENSHOT_URL ?? "http://127.0.0.1:3100/";
const candidates = [
  process.env.PLAYWRIGHT_CHROMIUM,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
];
const executablePath = candidates.find((p) => p != null && existsSync(p));

const out = new URL("../docs/screenshots/", import.meta.url);
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ executablePath });
const page = await browser.newPage({
  viewport: { width: 412, height: 915 },
  deviceScaleFactor: 2,
  locale: "ru-RU",
});

await page.goto(url);
await page.waitForSelector("[data-region-id]");

const shot = async (name) => {
  const path = fileURLToPath(new URL(`${name}.png`, out));
  await page.screenshot({ path });
  console.log(`docs/screenshots/${name}.png`);
};

await shot("setlist");

// Playing: the current song fills up, the transport shows the state and the time left.
await page.locator('nav [data-action="playstop"]').click();
await page.waitForTimeout(1500);
await shot("playing");

await page.locator('nav [data-action="playstop"]').click();
await page.locator('nav [data-action="about"]').click();
await shot("about");
await page.keyboard.press("Escape");

// The setlist editor with the search box in use.
await page.locator('label[data-action="edit"]').click();
await page.locator('main input[type="search"]').fill("a");
await page.waitForTimeout(200);
await shot("editor");

await browser.close();
