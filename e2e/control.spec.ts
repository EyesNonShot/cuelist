import { expect, type Locator, type Page, test } from "@playwright/test";
import { mockState, reaper, reset } from "./helpers";

/** That a song is fully on screen and not behind the playback controls, once scrolling has settled. */
async function expectVisible(page: Page, song: Locator) {
  await expect(song).toBeInViewport({ ratio: 1 });
  await expect
    .poll(async () => {
      const nav = await page.locator("nav").boundingBox();
      const box = await song.boundingBox();
      return (box?.y ?? 0) - ((nav?.y ?? 0) + (nav?.height ?? 0));
    })
    .toBeGreaterThanOrEqual(0);
}

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the playback controls stay on screen while the setlist scrolls", async ({
  page,
}) => {
  const scroller = page.locator(".overflow-y-scroll");
  await scroller.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  expect(await scroller.evaluate((e) => e.scrollTop)).toBeGreaterThan(100);

  for (const action of ["prev", "playpause", "stop", "next"]) {
    await expect(page.locator(`nav [data-action="${action}"]`)).toBeInViewport({
      ratio: 1,
    });
  }
});

test("the list follows the current song", async ({ page, request }) => {
  const last = page.locator('[data-region-id="18"]');
  const viewport = page.viewportSize();
  test.skip(
    viewport == null || viewport.height > 1400,
    "the whole list fits on screen",
  );
  await expect(last).not.toBeInViewport();

  // Playback reaches the last song, as if moved on from REAPER or by the region ending.
  const regions = (await mockState(request)).regions;
  const calm = regions[regions.length - 1];
  await reaper(request, `SET/POS/${calm.start + 1}`);

  await expect(last).toHaveClass(/selected/);
  await expectVisible(page, last);

  // Back to the first one.
  await reaper(request, "SET/POS/1");
  const first = page.locator('[data-region-id="1"]');
  await expect(first).toHaveClass(/selected/);
  await expectVisible(page, first);
});

test("the transport plays, pauses and stops REAPER", async ({
  page,
  request,
}) => {
  const play = page.locator('nav [data-action="playpause"]');
  const stop = page.locator('nav [data-action="stop"]');

  await play.click();
  await expect.poll(async () => (await mockState(request)).playState).toBe(1);

  await play.click();
  await expect.poll(async () => (await mockState(request)).playState).toBe(2);

  await play.click();
  await expect.poll(async () => (await mockState(request)).playState).toBe(1);

  await stop.click();
  await expect.poll(async () => (await mockState(request)).playState).toBe(0);
});

test("the current song and the time left are shown while playing", async ({
  page,
  request,
}) => {
  await reaper(request, "SET/POS/1");
  await page.locator('nav [data-action="playpause"]').click();

  await expect(page.locator("nav")).toContainText("Summer");
  await expect(page.locator("nav")).toContainText(/-\d+:\d{2}/);
});

test("tapping a song moves the playback position to it", async ({
  page,
  request,
}) => {
  const target = (await mockState(request)).regions[3];

  await page.locator(`[data-region-id="${target.id}"]`).click();

  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(target.start));
});

test("the previous and next buttons step through the parts of a song", async ({
  page,
  request,
}) => {
  const region = (await mockState(request)).regions[0];
  await reaper(request, `SET/POS/${region.start + 1}`);

  await page.locator('nav [data-action="next"]').click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBeGreaterThan(Math.round(region.start + 1));

  await page.locator('nav [data-action="prev"]').click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(region.start));
});
