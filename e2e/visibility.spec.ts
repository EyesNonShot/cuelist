import { expect, type Page, test } from "@playwright/test";
import { mockState, reset } from "./helpers";

// A phone in a pocket or with the screen locked must not keep asking REAPER about the transport: that burns battery
// and keeps the radio busy for nothing. Coming back to the app has to refresh it at once, not seconds later.
//
// A headless browser has no real tabs to hide (bringing another page to front leaves document.visibilityState at
// "visible"), so these tests drive the Page Visibility API by hand: they check our own logic — what the app does
// when the page reports itself hidden and visible again.

const HIDE_SCRIPT = `
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => window.__visibility ?? "visible",
  });
  window.setVisibilityForTest = (state) => {
    window.__visibility = state;
    document.dispatchEvent(new Event("visibilitychange"));
  };
`;

type VisibilityWindow = Window & { setVisibilityForTest(state: string): void };

async function setVisibility(page: Page, state: "hidden" | "visible") {
  await page.evaluate(
    (value) =>
      (window as unknown as VisibilityWindow).setVisibilityForTest(value),
    state,
  );
}

/** Counts every request the page makes to REAPER, returning a function that reads the count. */
async function countRequests(page: Page) {
  let count = 0;
  await page.route("**/_/**", (route) => {
    count += 1;
    return route.continue();
  });
  return () => count;
}

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.addInitScript(HIDE_SCRIPT);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("polling stops while the app is hidden and comes back at once", async ({
  page,
}) => {
  const requests = await countRequests(page);

  await page.waitForTimeout(500);
  const whileVisible = requests();
  expect(
    whileVisible,
    "the transport is polled about ten times a second while the app is on screen",
  ).toBeGreaterThan(2);

  await setVisibility(page, "hidden");
  await page.waitForTimeout(200);
  const hiddenFrom = requests();
  await page.waitForTimeout(1500);
  const hiddenTo = requests();
  expect(
    hiddenTo - hiddenFrom,
    "a hidden app keeps quiet instead of polling",
  ).toBeLessThanOrEqual(1);

  await setVisibility(page, "visible");
  await expect
    .poll(() => requests(), { timeout: 5000 })
    .toBeGreaterThan(hiddenTo + 2);
});

test("the transport still works after the app was hidden", async ({
  page,
  request,
}) => {
  await setVisibility(page, "hidden");
  await page.waitForTimeout(1500);
  await setVisibility(page, "visible");

  await page.locator('nav [data-action="playpause"]').click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);
});

test("a tap made while hidden still reaches REAPER", async ({
  page,
  request,
}) => {
  await setVisibility(page, "hidden");
  await page.waitForTimeout(300);

  // The page can be hidden while a command is still queued, and it must still go out.
  await page.locator('nav [data-action="playpause"]').click();
  await expect
    .poll(async () => (await mockState(request)).playState, { timeout: 10_000 })
    .toBe(1);
});
