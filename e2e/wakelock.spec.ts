import { expect, test } from "@playwright/test";
import { reset } from "./helpers";

/**
 * The screen must not go dark while the app is open. The browser hands the wake lock back on its own — on low battery,
 * in power saving mode — without the page ever going away, and the app has to ask for it again. ALEX met the opposite
 * on stage: the phone went to sleep in the middle of a show.
 */
test("the screen lock is asked for again when the browser takes it away", async ({
  page,
  request,
}) => {
  await reset(request);

  // Before the app mounts, and before anything is loaded: a stand-in for the browser's own wake lock.
  await page.addInitScript(() => {
    const asked: { takeAway: () => void }[] = [];
    (window as unknown as { __wakeLocks: unknown }).__wakeLocks = asked;

    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          const listeners: (() => void)[] = [];
          asked.push({
            takeAway: () => {
              for (const listener of listeners) {
                listener();
              }
            },
          });
          return {
            release: async () => {},
            addEventListener: (_type: string, listener: () => void) => {
              listeners.push(listener);
            },
          };
        },
      },
    });
  });

  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);

  const askedCount = () =>
    page.evaluate(
      () =>
        (window as unknown as { __wakeLocks: unknown[] }).__wakeLocks.length,
    );

  await expect.poll(askedCount).toBe(1);

  // The browser takes it away, and the page stays exactly where it is.
  await page.evaluate(() =>
    (
      window as unknown as { __wakeLocks: { takeAway: () => void }[] }
    ).__wakeLocks[0].takeAway(),
  );

  // It is asked for again, on its own, without the page ever being hidden or focused.
  await expect.poll(askedCount, { timeout: 5000 }).toBe(2);
});
