import { expect, type Page, test } from "@playwright/test";
import { mockState, reset } from "./helpers";

// What happens when the phone loses the Wi-Fi in the middle of a show: the app has to say so, keep trying, and be
// honest about what it can still deliver. Choosing a song can wait for the connection; a press of play cannot,
// because by the time the connection is back the moment has passed.

const REAPER_REQUESTS = "**/_/**";

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "online",
  );
});

/** Cuts the phone off from REAPER, the way a Wi-Fi dropout does. */
async function goOffline(page: Page) {
  await page.route(REAPER_REQUESTS, (route) => route.abort());
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "offline",
    { timeout: 10_000 },
  );
}

test("a lost connection is reported and comes back by itself", async ({
  page,
}) => {
  await goOffline(page);

  const status = page.locator("[data-status]");
  await expect(status).toContainText(/REAPER/);

  await page.unroute(REAPER_REQUESTS);
  await expect(status).toHaveAttribute("data-status", "online", {
    timeout: 10_000,
  });
});

test("a song tapped while the connection is down reaches REAPER when it is back", async ({
  page,
  request,
}) => {
  await goOffline(page);

  // Choosing a song is idempotent: it has to wait for the connection, however long that takes.
  const song = (await mockState(request)).regions[2];
  await page.locator(`[data-region-id="${song.id}"]`).click();
  await page.waitForTimeout(3000);

  await page.unroute(REAPER_REQUESTS);
  await expect
    .poll(async () => Math.round((await mockState(request)).position), {
      timeout: 10_000,
    })
    .toBe(Math.round(song.start));
});

test("a play tapped while the connection is down is thrown away and reported", async ({
  page,
  request,
}) => {
  await goOffline(page);

  await page.locator('nav [data-action="playstop"]').click();

  // The drummer has to learn that the press did not land, while it still matters.
  await expect(page.locator("[data-command-lost]")).toBeVisible({
    timeout: 10_000,
  });

  await page.unroute(REAPER_REQUESTS);
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "online",
    { timeout: 10_000 },
  );

  // And the song must not start half a minute later, in the middle of the set.
  await page.waitForTimeout(1500);
  expect((await mockState(request)).playState).toBe(0);
});

test("a play tapped while the connection is up is not thrown away", async ({
  page,
  request,
}) => {
  await page.locator('nav [data-action="playstop"]').click();

  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);
  await expect(page.locator("[data-command-lost]")).toBeHidden();
});

test("the transport keeps working after a connection loss", async ({
  page,
  request,
}) => {
  await goOffline(page);
  await page.unroute(REAPER_REQUESTS);
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "online",
    { timeout: 10_000 },
  );

  await page.locator('nav [data-action="playstop"]').click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);
});
