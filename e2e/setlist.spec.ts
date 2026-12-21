import { expect, test } from "@playwright/test";
import { mockState, reaper, reset, setlist } from "./helpers";

const search = 'main input[type="search"]';
const editToggle = 'label[data-action="edit"]';

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the search box belongs to the editor, and leaving it shows every song again", async ({
  page,
}) => {
  // On stage there is nothing to search: the setlist is what it is.
  await expect(page.locator(search)).toHaveCount(0);

  await page.locator(editToggle).click();
  await page.locator(search).fill("Rain");
  await expect(page.locator("[data-region-id]")).toHaveCount(1);

  // Back to the setlist: no box and no leftover filter hiding songs from the drummer.
  await page.locator(editToggle).click();
  await expect(page.locator(search)).toHaveCount(0);
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the setlist opens at the top, not at the song the transport is sitting in", async ({
  page,
  request,
}) => {
  // A laptop coming back from a soundcheck: the transport is parked at the very end of the programme, so a jump to
  // the current song would be unmistakable. The song is taken from the mock rather than written down, so the test does
  // not depend on how long the mock makes each song.
  const regions = (await mockState(request)).regions;
  const song = regions[regions.length - 1];
  await reaper(request, `SET/POS/${song.start + 30}`);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);

  // It really is that song the transport is on, so a jump to it would be plain to see.
  await expect(page.locator("nav")).toContainText(song.name);

  // And the list still starts where the setlist starts. Opening the app used to drop the drummer halfway down the
  // programme with no idea what came before — ALEX saw it on a phone. Scrolling to the current song is for when
  // playback moves on to it, not for the moment the app finds out where the transport is.
  expect(
    await page.locator(".overflow-y-scroll").evaluate((e) => e.scrollTop),
  ).toBe(0);
});

test("the search filters the setlist and marks the match", async ({ page }) => {
  await page.locator(editToggle).click();
  await page.locator(search).fill("Rain");

  await expect(page.locator("[data-region-id]")).toHaveCount(1);
  await expect(page.locator("[data-region-id] mark")).toHaveText("Rain");

  await page.locator(search).fill("no such song");
  await expect(page.locator("[data-region-id]")).toHaveCount(0);
  await expect(page.locator("main p").first()).toBeVisible();
});

test("a song can be found by its number", async ({ page }) => {
  await page.locator(editToggle).click();
  await page.locator(search).fill("#7");
  await expect(page.locator('[data-region-id="7"]')).toHaveCount(1);
});

test("a long name neither widens the card nor moves the block button", async ({
  page,
}) => {
  await page.locator(editToggle).click();

  const geometry = async () =>
    page.evaluate(() => {
      const rows: Array<{ card: number; block: number; overflows: boolean }> =
        [];
      for (const row of document.querySelectorAll("[data-region-id]")) {
        const card = row.querySelector('[data-action="toggle-song"]');
        const block = row.querySelector('[data-action="block-start"]');
        if (card && block) {
          rows.push({
            card: Math.round(card.getBoundingClientRect().width),
            block: Math.round(block.getBoundingClientRect().left),
            overflows: row.scrollWidth > row.clientWidth,
          });
        }
      }
      return rows;
    });

  // Cards are one size on screen, and the block button stands in one place.
  const before = await geometry();
  expect(new Set(before.map((row) => row.card)).size).toBe(1);
  expect(new Set(before.map((row) => row.block)).size).toBe(1);

  // The longest name a setlist has any business carrying, in a row that had room to spare. Before the fix this row
  // ran 24 pixels past the screen and took the block button with it.
  await page.evaluate(() => {
    const span = document.querySelector(
      '[data-region-id] [data-action="toggle-song"] span',
    );
    if (span) {
      span.textContent = "6. Каламбия пикчерз не представляет и не собирается";
    }
  });

  const after = await geometry();
  expect(new Set(after.map((row) => row.card)).size).toBe(1);
  expect(new Set(after.map((row) => row.block)).size).toBe(1);
  expect(after.map((row) => row.overflows)).not.toContain(true);
  expect(after.map((row) => row.card)).toEqual(before.map((row) => row.card));

  // The tick keeps to its own column on the right, and the name stops before it. The ink is measured with a Range:
  // the span carries a right padding for the tick, so its border box says nothing useful about where the text ends.
  const ticks = await page.evaluate(() => {
    const lefts: number[] = [];
    const gaps: number[] = [];
    for (const row of document.querySelectorAll("[data-region-id]")) {
      const card = row.querySelector('[data-action="toggle-song"]');
      const span = card?.querySelector("span");
      const tick = card?.querySelector("svg");
      if (!tick) {
        continue;
      }
      lefts.push(Math.round(tick.getBoundingClientRect().left));
      if (span) {
        // What is visible, not what is laid out: a truncated span lays its text out past the edge it clips at.
        const range = document.createRange();
        range.selectNodeContents(span);
        const ink = range.getBoundingClientRect();
        const box = span.getBoundingClientRect();
        const pad = Number.parseFloat(getComputedStyle(span).paddingRight) || 0;
        const clipEdge = box.right - pad;
        const visible =
          ink.width > 0 ? Math.min(ink.right, clipEdge) : clipEdge;
        gaps.push(Math.round(tick.getBoundingClientRect().left - visible));
      }
    }
    return { lefts, gaps };
  });

  expect(ticks.lefts.length).toBeGreaterThan(0);
  expect(new Set(ticks.lefts).size).toBe(1);
  expect(Math.min(...ticks.gaps)).toBeGreaterThanOrEqual(0);
});

test("a song chosen in the editor goes to the end of the programme", async ({
  page,
  request,
}) => {
  const played = async () =>
    (await setlist(request))
      .split(",")
      .filter((item) => item.startsWith("1"))
      .map((item) => Number(item.slice(1)));

  await page.locator(editToggle).click();

  // Switch two songs off, so there is something to choose again.
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await page
    .locator('[data-region-id="6"] [data-action="toggle-song"]')
    .click();
  await expect
    .poll(played)
    .toEqual([1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);

  // Choose them in this order: 6 and then 5. The programme is built by the order of the taps.
  await page
    .locator('[data-region-id="6"] [data-action="toggle-song"]')
    .click();
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await expect
    .poll(played)
    .toEqual([1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 6, 5]);
});

test("switching a song off leaves the order of the others alone", async ({
  page,
  request,
}) => {
  const played = async () =>
    (await setlist(request))
      .split(",")
      .filter((item) => item.startsWith("1"))
      .map((item) => Number(item.slice(1)));

  await page.locator(editToggle).click();

  // Build an order that is not the order of the ids: song 5 goes out of the programme and back in at the end.
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await expect
    .poll(played)
    .toEqual([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 5]);

  // Now switch the first song of the programme off: it drops to the bottom, and nothing else moves.
  await page
    .locator('[data-region-id="1"] [data-action="toggle-song"]')
    .click();
  await expect
    .poll(played)
    .toEqual([2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 5]);
});

test("skipping a song takes it out of the setlist and stores it in the project", async ({
  page,
  request,
}) => {
  await page.locator('label[data-action="edit"]').click();

  const row = page.locator('[data-region-id="2"]');
  await row.locator('[data-action="toggle-song"]').click();
  await expect(row.locator('[data-action="toggle-song"]')).not.toHaveClass(
    /selected/,
  );

  await page.locator('label[data-action="edit"]').click();
  await expect(page.locator('[data-region-id="2"]')).toHaveCount(0);
  await expect(page.locator("[data-region-id]")).toHaveCount(17);

  // The skipped song goes to the end of the stored setlist, marked with a leading zero.
  await expect.poll(async () => setlist(request)).toMatch(/,02$/);
});

test("every song can be switched off and back on in one tap", async ({
  page,
  request,
}) => {
  await page.locator('label[data-action="edit"]').click();

  await page.locator('[data-action="reset-all"]').click();
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
  await expect.poll(async () => setlist(request)).toMatch(/^01,02/);

  await page.locator('label[data-action="edit"]').click();
  await expect(page.locator("[data-region-id]")).toHaveCount(0);

  await page.locator('label[data-action="edit"]').click();
  await page.locator('[data-action="select-all"]').click();
  await expect.poll(async () => setlist(request)).toMatch(/^11,12/);

  await page.locator('label[data-action="edit"]').click();
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the order of the songs is kept in the project", async ({
  page,
  request,
}) => {
  await page.locator('label[data-action="edit"]').click();

  await page
    .locator('[data-region-id="2"]')
    .locator('[data-action="move-up"]')
    .click();

  await expect.poll(async () => setlist(request)).toMatch(/^12,11/);
});

test("a search filter does not lose the songs it hides", async ({
  page,
  request,
}) => {
  await page.locator(editToggle).click();
  await page.locator(search).fill("Rain");

  const row = page.locator('[data-region-id="9"]');
  await expect(row).toHaveCount(1);
  await row.locator('[data-action="toggle-song"]').click();

  await page.locator(search).fill("");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);

  // Every song is still there, including the one the filter was hiding.
  await expect
    .poll(async () => (await setlist(request)).split(",").length, {
      timeout: 10_000,
    })
    .toBe(18);
  const stored = await setlist(request);
  expect(stored).toContain("09");
  expect(await mockState(request)).toBeTruthy();
});

test("reset all clears the arrangement and puts the project's own order back", async ({
  page,
  request,
}) => {
  const played = async () =>
    (await setlist(request))
      .split(",")
      .filter((item) => item.startsWith("1"))
      .map((item) => Number(item.slice(1)));

  await page.locator(editToggle).click();

  // Build an order that is not the project's: song 5 goes out of the programme and back in at the end.
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();
  await expect
    .poll(played)
    .toEqual([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 5]);

  await page.locator('[data-action="reset-all"]').click();

  // Everything is switched off, and the list is back in the order the project came in.
  await expect.poll(played).toEqual([]);
  await expect(page.locator("[data-region-id]").first()).toHaveAttribute(
    "data-region-id",
    "1",
  );
  await expect
    .poll(async () =>
      (await setlist(request)).split(",").map((item) => Number(item.slice(1))),
    )
    .toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
});

test("markers inside songs are never asked for, so they cannot reach the setlist", async ({
  page,
}) => {
  // A person will put markers inside a song while working on playbacks or rehearsing, and ALEX wants that to change
  // nothing at all. The app asks REAPER about the transport, the regions and the setlist stored in the project — and
  // about nothing else. Not "markers are filtered out", but "markers are never looked at".
  const asked: string[] = [];
  await page.route("**/_/**", (route) => {
    asked.push(route.request().url());
    return route.continue();
  });

  await page.reload();
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
  await page.waitForTimeout(500);

  expect(asked.some((url) => url.includes("REGION"))).toBe(true);
  expect(
    asked.filter((url) => url.includes("MARKER")),
    "the app must not ask REAPER for markers",
  ).toEqual([]);
});

test("the bulk buttons mean the whole setlist, search or not", async ({
  page,
  request,
}) => {
  const skipped = async () =>
    (await setlist(request)).split(",").filter((item) => item.startsWith("0"))
      .length;

  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();

  // Look at one song only: the filter is a way of looking, not a selection.
  await page.locator(search).fill("#5");
  await expect(page.locator("[data-region-id]")).toHaveCount(1);

  await page.locator('[data-action="select-all"]').click();
  await expect.poll(skipped).toBe(0);

  await page.locator('[data-action="reset-all"]').click();
  await expect.poll(skipped).toBe(18);

  // And the order the project came in is back, whatever the search box says.
  await expect
    .poll(async () =>
      (await setlist(request)).split(",").map((item) => Number(item.slice(1))),
    )
    .toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
});

test("leaving the editor saves the project, and coming straight back does not", async ({
  page,
  request,
}) => {
  const saves = async () =>
    (await mockState(request)).commands.filter((command) =>
      command.includes("40026"),
    ).length;

  await page.locator(editToggle).click();

  // Out and straight back in: the person is having a look, not finishing, and nothing should be written.
  await page.locator(editToggle).click();
  await page.locator(editToggle).click();
  await page.waitForTimeout(3000);
  expect(await saves()).toBe(0);

  // Out and stay out: the programme reaches the file on disk, which is what keeps a dead laptop from taking it away.
  await page.locator(editToggle).click();
  await expect.poll(saves, { timeout: 5000 }).toBe(1);
});
