import { expect, test } from "@playwright/test";
import { mockState, reset, setlist } from "./helpers";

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
