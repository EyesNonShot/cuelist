// Takes the screenshots used in the manual and on the landing page, from the app running against the mock REAPER.
//
//   npm run dev:mock          # in one terminal, then
//   node scripts/screenshot.mjs
//
// SCREENSHOT_URL points at another instance (the default is the mock on 3100 used by the tests) and
// PLAYWRIGHT_CHROMIUM at the browser to drive.

import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { executablePath } from "./chromium.mjs";

const url = process.env.SCREENSHOT_URL ?? "http://127.0.0.1:3100/";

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

// Two blocks, so that the setlist in the picture carries the headers the landing page and the manual talk about. They
// are set through the editor, the way a band would set them: the mock starts with no blocks at all, and the tests rely
// on that, so the blocks cannot simply be put into its initial state.
await page.locator('label[data-action="edit"]').click();
// The block button is a switch, and the mock keeps its state between page loads: a block that is already marked must
// be left alone, or the second run switches it off and the picture comes out with no blocks in it at all.
const markBlock = async (index) => {
  const button = page.locator('[data-action="block-start"]').nth(index);
  const classes = (await button.getAttribute("class")) ?? "";
  if (!classes.includes("bg-emerald")) {
    await button.click();
  }
};
await markBlock(0);
await markBlock(4);
await page.waitForTimeout(200);
await page.locator('label[data-action="edit"]').click();
await page.waitForTimeout(400);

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
