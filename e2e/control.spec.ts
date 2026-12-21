import { readFileSync } from "node:fs";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { mockState, reaper, reset } from "./helpers";

const playStop = 'nav [data-action="playstop"]';
const editToggle = 'label[data-action="edit"]';

/** That a song is fully on screen and not behind the playback controls, once scrolling has settled. */
async function expectVisible(page: Page, song: Locator) {
  // The keys are sized from the viewport width, so the layout works in fractions of a pixel and a row can end up a
  // sliver outside the fold. What matters is that the row is not hidden behind the transport, which is checked next.
  await expect(song).toBeInViewport({ ratio: 0.98 });
  await expect
    .poll(async () => {
      const nav = await page.locator("nav").boundingBox();
      const box = await song.boundingBox();
      return (box?.y ?? 0) - ((nav?.y ?? 0) + (nav?.height ?? 0));
    })
    .toBeGreaterThanOrEqual(0);
}

/** Waits until the app has noticed where the transport is, which is what play and stop act on. */
async function expectCurrentSong(page: Page, name: string) {
  await expect(page.locator("nav")).toContainText(name);
}

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the three playback controls stay on screen while the setlist scrolls", async ({
  page,
}) => {
  const scroller = page.locator(".overflow-y-scroll");
  await scroller.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  expect(await scroller.evaluate((e) => e.scrollTop)).toBeGreaterThan(100);

  for (const action of ["prev", "playstop", "next"]) {
    await expect(page.locator(`nav [data-action="${action}"]`)).toBeInViewport({
      ratio: 1,
    });
  }
});

test("the editor takes the transport away and gives the room to the setlist", async ({
  page,
}) => {
  // On stage the three keys are the whole point, and they are there.
  for (const action of ["prev", "playstop", "next"]) {
    await expect(page.locator(`nav [data-action="${action}"]`)).toBeVisible();
  }

  const listHeight = () =>
    page.locator(".overflow-y-scroll").evaluate((e) => e.clientHeight);
  const before = await listHeight();

  await page.locator(editToggle).click();

  // In the editor they step aside: with the keyboard up a phone has no room to spare, and the programme is not
  // rearranged with the transport in reach. ALEX asked for this after the keyboard covered the search results.
  for (const action of ["prev", "playstop", "next"]) {
    await expect(page.locator(`nav [data-action="${action}"]`)).toHaveCount(0);
  }

  // The room really does go to the list, and the display stays: it still says which song the transport is sitting in.
  expect(await listHeight()).toBeGreaterThan(before);
  await expect(page.locator("nav .lcd")).toBeVisible();

  await page.locator(editToggle).click();
  for (const action of ["prev", "playstop", "next"]) {
    await expect(page.locator(`nav [data-action="${action}"]`)).toBeVisible();
  }
});

test("the middle key is the biggest one, and the three still fit", async ({
  page,
}) => {
  const sizes = await page.evaluate(() => {
    const box = (action: string) => {
      const element = document.querySelector(`nav [data-action="${action}"]`);
      if (!element) {
        return null;
      }
      const rect = element.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    };
    const first = document.querySelector('nav [data-action="prev"]');
    const last = document.querySelector('nav [data-action="next"]');
    return {
      prev: box("prev"),
      play: box("playstop"),
      next: box("next"),
      left: first ? Math.round(first.getBoundingClientRect().left) : null,
      right: last ? Math.round(last.getBoundingClientRect().right) : null,
      viewport: window.innerWidth,
    };
  });

  // Square keys, and the middle one clearly larger than its neighbours: it is pressed ten times more often.
  expect(sizes.play).not.toBeNull();
  expect(sizes.play?.width).toBe(sizes.play?.height);
  expect(sizes.play?.width).toBeGreaterThan(sizes.prev?.width ?? 0);
  expect(sizes.play?.width).toBeGreaterThan(sizes.next?.width ?? 0);

  // The three still fit the width of the phone: a bigger key may not push the row off the screen.
  expect(sizes.left).not.toBeNull();
  expect(sizes.left ?? -1).toBeGreaterThanOrEqual(0);
  expect(sizes.right ?? Number.MAX_SAFE_INTEGER).toBeLessThanOrEqual(
    sizes.viewport,
  );
});

test("the list follows the current song", async ({ page, request }) => {
  const last = page.locator('[data-region-id="18"]');
  const viewport = page.viewportSize();
  test.skip(
    viewport == null || viewport.height > 1400,
    "the whole list fits on screen",
  );
  await expect(last).not.toBeInViewport();

  const regions = (await mockState(request)).regions;
  const calm = regions[regions.length - 1];
  await reaper(request, `SET/POS/${calm.start + 1}`);

  await expect(last).toHaveClass(/selected/);
  await expectVisible(page, last);

  await reaper(request, "SET/POS/1");
  const first = page.locator('[data-region-id="1"]');
  await expect(first).toHaveClass(/selected/);
  await expectVisible(page, first);
});

test("one button plays and stops REAPER", async ({ page, request }) => {
  const button = page.locator(playStop);
  await expect(button).not.toHaveClass(/is-selected/);

  await button.click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);
  await expect(button).toHaveClass(/is-selected/);

  await button.click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(0);
  await expect(button).not.toHaveClass(/is-selected/);
});

test("playing a song that is already at its start sends only the play", async ({
  page,
  request,
}) => {
  const song = (await mockState(request)).regions[2];
  await page.locator(`[data-region-id="${song.id}"]`).click();
  await expect(page.locator("nav")).toContainText(song.name);

  const before = (await mockState(request)).commands.length;
  await page.locator(playStop).click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);

  // Choosing the song prepared it: the time selection is the song and the cursor is at its beginning, so the press
  // has nothing to add. Sending it again on every press was two commands for nothing.
  const sent = (await mockState(request)).commands.slice(before);
  expect(sent).toContain("1007");
  expect(sent.some((command) => command.startsWith("SET/POS"))).toBe(false);
});

test("playing a song always starts it from the beginning", async ({
  page,
  request,
}) => {
  const song = (await mockState(request)).regions[1];

  // Somebody moved the cursor into the middle of the song at the desk.
  await reaper(request, `SET/POS/${song.start + 30}`);
  await expectCurrentSong(page, song.name);

  const before = (await mockState(request)).commands.length;
  await page.locator(playStop).click();

  // A second of tolerance: the mock REAPER plays in real time.
  await expect
    .poll(async () => (await mockState(request)).position - song.start, {
      timeout: 10_000,
    })
    .toBeLessThan(2);
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);

  // The cursor was not where the song begins, so the app put it back there before playing.
  expect(
    (await mockState(request)).commands
      .slice(before)
      .some((command) => command.startsWith("SET/POS")),
  ).toBe(true);
});

test("stopping leaves the cursor at the start of the song", async ({
  page,
  request,
}) => {
  const song = (await mockState(request)).regions[1];

  // Playback is running, started from the middle of the song at the desk.
  await reaper(request, `SET/POS/${song.start + 30};1007;TRANSPORT`);
  await expectCurrentSong(page, song.name);
  await expect(page.locator(playStop)).toHaveClass(/is-selected/);

  await page.locator(playStop).click();

  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(0);
  await expect
    .poll(async () => Math.round((await mockState(request)).position), {
      timeout: 10_000,
    })
    .toBe(Math.round(song.start));
});

test("the panel says when REAPER has repeat on, and offers no control for it", async ({
  page,
  request,
}) => {
  // The engineer switched it on in REAPER. The app does not touch it: it is not a stage control.
  await reaper(request, "1068;TRANSPORT");

  const warning = page.locator("[data-repeat-on]");
  await expect(warning).toBeVisible({ timeout: 10_000 });
  expect(await warning.evaluate((element) => element.tagName)).toBe("SPAN");
});

test("the panel says when a track is soloed in REAPER, and offers no control for it", async ({
  page,
}) => {
  // The engineer soloed a track in the mixer, and one solo silences every other track — so the whole playback is gone.
  // The flags are the ones measured on ALEX's machine: 176 is an ordinary track with solo on.
  await page.route(/TRACK/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/plain",
      body: [
        "NTRACK\t2",
        "TRACK\t0\tMASTER\t512\t1.000000\t0.000000\t-1500\t-1500\t1.000000\t3\t0\t0\t1\t0",
        "TRACK\t1\tCLICK\t176\t1.000000\t0.000000\t-1500\t-1500\t1.000000\t3\t0\t0\t0\t0",
      ].join("\n"),
    }),
  );

  await page.goto("/");
  const mark = page.locator("[data-solo-on]");
  await expect(mark).toBeVisible({ timeout: 10_000 });
  await expect(mark).toHaveText("SOLO ON");
  expect(await mark.evaluate((element) => element.tagName)).toBe("SPAN");

  // Red, and holding the right edge of the row: a solo is the sound already gone, not a warning about what may happen.
  await expect(mark).toHaveClass(/text-red-/);
  const edges = await page.evaluate(() => {
    const right = (element: Element | null) =>
      element ? Math.round(element.getBoundingClientRect().right) : null;
    return {
      mark: right(document.querySelector("[data-solo-on]")),
      row: right(document.querySelector(".lcd")),
    };
  });
  expect(edges.mark).toBe(edges.row);

  // And it stays put. The transport answers ten times a second and carries no track lines, so a reply without tracks
  // must not clear what the last one with tracks said — otherwise the mark flickers, which is exactly what ALEX saw.
  const missing = await page.evaluate(async () => {
    let gone = 0;
    for (let sample = 0; sample < 30; sample += 1) {
      if (!document.querySelector("[data-solo-on]")) {
        gone += 1;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return gone;
  });
  expect(missing).toBe(0);
});

test("the About screen offers every road to the author, with the details already written in", async ({
  page,
}) => {
  await page.locator('[data-action="about"]').click();

  const brand = JSON.parse(readFileSync("brand.json", "utf8"));

  // Telegram is opened through its own scheme rather than through a universal link: on ALEX's phone the https one landed
  // in a browser tab on the t.me page, and whether the phone hands it to the app is a matter of its settings.
  const deepLink = brand.links.telegram.replace(
    "https://t.me/",
    "tg://resolve?domain=",
  );

  // The order of the screen, which ALEX set out himself: the author, then support right under the name, then the
  // contacts, and only then the two reasons to write. Support used to be one more row among the contacts, where it read
  // as another way to write rather than as what keeps the app free.
  const order = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "[data-about] [data-support-project], [data-about] [data-contact-email], [data-about] [data-report-box]",
      ),
    ).map((element) =>
      element.hasAttribute("data-support-project")
        ? "support"
        : element.hasAttribute("data-contact-email")
          ? "contacts"
          : "report",
    ),
  );
  expect(order).toEqual(["support", "contacts", "report"]);

  // The button opens the roads rather than jumping straight into a letter. One letter is a promise a desktop without a
  // mail program cannot keep: ALEX pressed it there and the browser came up and sat there doing nothing at all.
  const reportOpen = page.locator('[data-write-open="report-problem"]');
  await expect(reportOpen).toBeVisible();
  await reportOpen.click();

  const reportBox = page.locator("[data-report-box]");
  await expect(reportBox.locator('[data-write="telegram"]')).toHaveAttribute(
    "href",
    deepLink,
  );
  const issue = await reportBox
    .locator('[data-write="github"]')
    .getAttribute("href");
  expect(issue?.startsWith(`${brand.links.github}/issues/new?`)).toBe(true);

  // The letter still carries what the author needs, so nobody has to look the version up before writing.
  const mail = await reportBox
    .locator('[data-write="email"]')
    .getAttribute("href");
  expect(mail?.startsWith(`mailto:${brand.author.email}?`)).toBe(true);
  const body = decodeURIComponent(mail?.split("&body=")[1] ?? "");
  expect(body).toContain("CueList 3.");
  expect(body).toMatch(/\d{4}-\d{2}-\d{2}/);
  // And nothing more: the raw user agent is a museum of compatibility relics, and half of it says nothing at all.
  expect(body).not.toContain("Mozilla");
  expect(body).not.toContain("AppleWebKit");

  // The address in full, for the machine where the letter never opens. That is the whole reason the line is there.
  await expect(reportBox.getByText(brand.author.email)).toBeVisible();

  // Paid work opens roads of its own: the box used to end with "write to me as well", which named neither what the work
  // was nor where to write. Telegram and the post, but no public issue — a job is not a bug.
  const workOpen = page.locator('[data-write-open="custom-work"]');
  await expect(workOpen).toBeVisible();
  await workOpen.click();

  const workBox = page.locator("[data-custom-work-box]");
  const workMail = await workBox
    .locator('[data-write="email"]')
    .getAttribute("href");
  expect(workMail?.startsWith(`mailto:${brand.author.email}?`)).toBe(true);
  await expect(workBox.locator('[data-write="telegram"]')).toHaveAttribute(
    "href",
    deepLink,
  );
  await expect(workBox.locator('[data-write="github"]')).toHaveCount(0);

  // The letter is the paid-work one and not the report one. Compared as subjects rather than by looking for a word:
  // the app is bilingual and a letter follows the reader's language, so a Russian word would only ever pass in one.
  const subjectOf = (href: string | null) =>
    decodeURIComponent(href ?? "")
      .split("subject=")[1]
      ?.split("&")[0] ?? "";
  expect(subjectOf(workMail)).not.toBe("");
  expect(subjectOf(workMail)).not.toBe(subjectOf(mail));

  // The support button goes where brand.json says.
  await expect(page.locator("[data-support-project]")).toHaveAttribute(
    "href",
    brand.links.donate,
  );

  // The website as its own address, and the three marks in a row. ALEX asked for both: the words "site and manual" gave
  // way to the address a reader recognises, and four full-width rows gave way to one row of marks, because a column of
  // four heavy buttons on a screen that is mostly buttons read as a wall.
  await expect(page.locator("[data-contact-site]")).toHaveText(
    brand.links.site.replace(/^https?:\/\//, ""),
  );
  await expect(page.locator("[data-contact-telegram]")).toHaveAttribute(
    "href",
    deepLink,
  );
  await expect(page.locator("[data-contact-github]")).toHaveAttribute(
    "href",
    brand.links.github,
  );
  await expect(page.locator("[data-contact-email]")).toHaveAttribute(
    "href",
    `mailto:${brand.links.email}`,
  );

  // Centre-aligned throughout, prose included. ALEX asked for the buttons to be centred and the paragraphs followed, so
  // this keeps the next paragraph added to that screen from quietly going back to the left edge.
  const ragged = await page.evaluate(() => {
    const dialog = document.querySelector("[data-about]");
    if (!dialog) return -1;
    return Array.from(dialog.querySelectorAll("p, dt, dd, h2, h3")).filter(
      (element) => getComputedStyle(element).textAlign !== "center",
    ).length;
  });
  expect(ragged).toBe(0);
});

test("the display is drawn in the font carried by the file", async ({
  page,
}) => {
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts).map(
      (face) => `${face.family}/${face.status}`,
    );
  });

  // A font that failed to load would leave the system face in place and the display would stop looking like a screen.
  expect(fonts).toContain("Screen/loaded");
  await expect(page.locator(".lcd-name")).toHaveCSS("font-family", /Screen/);
});

test("the display shows the song, then the time left while it plays", async ({
  page,
  request,
}) => {
  await reaper(request, "SET/POS/1");

  const name = page.locator(".lcd-name");
  const time = page.locator(".lcd-time");

  await expect(name).toHaveText("Summer");
  // Stopped: how long the song runs.
  await expect(time).toHaveText("2:30");

  await page.locator(playStop).click();

  // Playing: what is left, behind a minus.
  await expect(time).toHaveText(/^-2:\d{2}$/);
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

test("previous and next move between songs", async ({ page, request }) => {
  const regions = (await mockState(request)).regions;
  const [first, second, third] = regions;

  await page.locator(`[data-region-id="${first.id}"]`).click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(first.start));

  await page.locator('nav [data-action="next"]').click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(second.start));

  await page.locator('nav [data-action="next"]').click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(third.start));

  await page.locator('nav [data-action="prev"]').click();
  await expect
    .poll(async () => Math.round((await mockState(request)).position))
    .toBe(Math.round(second.start));
});
