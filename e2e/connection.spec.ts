import { expect, test } from "@playwright/test";
import { mockState, reset } from "./helpers";

// What happens when the phone loses the Wi-Fi in the middle of a show: it has to say so, keep trying, and not throw
// away the taps that were made while REAPER was out of reach.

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

test("a lost connection is reported and comes back by itself", async ({
  page,
}) => {
  await page.route(REAPER_REQUESTS, (route) => route.abort());

  const status = page.locator("[data-status]");
  await expect(status).toHaveAttribute("data-status", "offline", {
    timeout: 10_000,
  });
  await expect(status).toContainText(/REAPER/);

  await page.unroute(REAPER_REQUESTS);
  await expect(status).toHaveAttribute("data-status", "online", {
    timeout: 10_000,
  });
});

test("a tap made while the connection is down still reaches REAPER", async ({
  page,
  request,
}) => {
  await page.route(REAPER_REQUESTS, (route) => route.abort());
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "offline",
    { timeout: 10_000 },
  );

  await page.locator('nav [data-action="playpause"]').click();
  await page.waitForTimeout(300);

  await page.unroute(REAPER_REQUESTS);
  await expect
    .poll(async () => (await mockState(request)).playState, {
      timeout: 10_000,
    })
    .toBe(1);
});

test("the transport keeps working after a connection loss", async ({
  page,
  request,
}) => {
  await page.route(REAPER_REQUESTS, (route) => route.abort());
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "offline",
    { timeout: 10_000 },
  );
  await page.unroute(REAPER_REQUESTS);
  await expect(page.locator("[data-status]")).toHaveAttribute(
    "data-status",
    "online",
    { timeout: 10_000 },
  );

  await page.locator('nav [data-action="playpause"]').click();
  await expect
    .poll(async () => (await mockState(request)).playState, {
      timeout: 10_000,
    })
    .toBe(1);
});
