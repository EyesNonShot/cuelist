import { type APIRequestContext, expect, test } from "@playwright/test";
import { mockState, reset } from "./helpers";

const editToggle = 'label[data-action="edit"]';

/** What the app stored in the project for the blocks, as REAPER would hand it back. */
async function stored(
  request: APIRequestContext,
  key: string,
): Promise<string> {
  return (await mockState(request)).extState[key] ?? "";
}

const blockStarts = (request: APIRequestContext) =>
  stored(request, "BANDUI/blockStarts");

const blockNames = (request: APIRequestContext) =>
  stored(request, "BANDUI/blockNames");

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("a song marked in the editor opens a block, and the project remembers it", async ({
  page,
  request,
}) => {
  await expect(page.locator("[data-block-header]")).toHaveCount(0);

  await page.locator(editToggle).click();

  // The one control in the editor that is not the transport: it has to be reachable on a phone.
  const flag = page.locator('[data-region-id="5"] [data-action="block-start"]');
  await expect(flag).toBeInViewport();
  await flag.click();

  // A block with no name of its own is shown under its number, over the song that opens it.
  const header = page.locator("[data-block-header]");
  await expect(header).toHaveCount(1);

  // In the editor the name sits in a field, so a block with no name of its own shows its number as the placeholder:
  // what a person reads on screen either way.
  await expect(header.locator("[data-block-name]")).toHaveAttribute(
    "placeholder",
    "Block 1",
  );
  await expect(header).toHaveAttribute("data-block-header", "5");
  await expect.poll(() => blockStarts(request)).toBe("5");
});

test("the block name is written above the song that opens it", async ({
  page,
  request,
}) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();

  // The name belongs to the header, and the header stands over the song it names: under the song it read as part of
  // the song and confused ALEX.
  const field = page.locator('[data-block-header="5"] [data-block-name="5"]');
  await expect(field).toBeVisible();
  const fieldBox = await field.boundingBox();
  const songBox = await page.locator('[data-region-id="5"]').boundingBox();
  if (!fieldBox || !songBox)
    throw new Error("the editor did not lay out the block header");
  expect(fieldBox.y).toBeLessThan(songBox.y);

  await field.fill("Первое отделение");
  await field.blur();

  await expect(field).toHaveValue("Первое отделение");
  await expect.poll(() => blockNames(request)).toBe("5=Первое отделение");

  // The blocks travel in the project: after a reload the app reads them back.
  await page.reload();
  await expect(page.locator("[data-block-header]")).toContainText(
    "Первое отделение",
  );
});

test("a block header is a signpost, not a control", async ({
  page,
  request,
}) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();
  await page.locator(editToggle).click();

  const header = page.locator("[data-block-header]");
  await expect(header).toBeVisible();
  expect(await header.evaluate((node) => node.tagName)).toBe("DIV");
  await expect(header).not.toHaveAttribute("data-action");

  const before = (await mockState(request)).commands.length;
  await header.click();
  await page.waitForTimeout(400);

  // Tapping it does nothing at all: not even a request goes out.
  expect((await mockState(request)).commands.slice(before)).toEqual([]);
});

test("the last song of a block is marked, and the state row warns on it", async ({
  page,
}) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();
  await page.locator(editToggle).click();

  // The block runs from its song to the end of the programme, so the last song carries the mark.
  await expect(
    page.locator('[data-region-id="18"] [data-block-end="5"]'),
  ).toHaveCount(1);
  await expect(page.locator("[data-block-end]")).toHaveCount(1);

  // Stand on that song: the state row under the screen warns that the break is next. The block's own name is not
  // repeated up there any more — it stands in the setlist, which is scrolled to the song being played.
  await page.locator('[data-region-id="18"]').click();
  await expect(page.locator("[data-block-end-warning]")).toBeVisible();
  await expect(page.locator("[data-block-current]")).toHaveCount(0);

  // At the left edge of the row under the screen, so the words sit still instead of crowding the state in the middle.
  const edges = await page.evaluate(() => {
    const left = (element: Element | null) =>
      element ? Math.round(element.getBoundingClientRect().left) : null;
    return {
      mark: left(document.querySelector("[data-block-end-warning]")),
      row: left(document.querySelector(".lcd")),
    };
  });
  expect(edges.mark).toBe(edges.row);
});

test("switching off the song that opens a block hands the block to the next song", async ({
  page,
  request,
}) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();
  await page.locator('[data-block-name="5"]').fill("Первое отделение");
  await page.locator('[data-block-name="5"]').blur();
  await page
    .locator('[data-region-id="5"] [data-action="toggle-song"]')
    .click();

  // A block belongs to the place in the programme, not to the song that happened to stand there: the break stays
  // where it was — over song 6 now — and its name travels with it.
  await expect(page.locator("[data-block-header]")).toHaveAttribute(
    "data-block-header",
    "6",
  );
  await expect(page.locator('[data-block-name="6"]')).toHaveValue(
    "Первое отделение",
  );
  await expect.poll(() => blockStarts(request)).toBe("6");
  await expect.poll(() => blockNames(request)).toBe("6=Первое отделение");

  await page.locator(editToggle).click();
  await expect(
    page.locator("[data-block-header] + [data-region-id]"),
  ).toHaveAttribute("data-region-id", "6");
});

test("the block header stays out of the way while a search is on", async ({
  page,
}) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();

  // The song that opens the block is filtered out, so the header would lie about where the block starts.
  await page.locator('main input[type="search"]').fill("#6");
  await expect(page.locator("[data-region-id]")).toHaveCount(1);
  await expect(page.locator("[data-block-header]")).toHaveCount(0);

  // It came through the filter itself: the header is honest and stays.
  await page.locator('main input[type="search"]').fill("#5");
  await expect(page.locator("[data-block-header]")).toHaveCount(1);
});

test("reset all takes the blocks with it", async ({ page, request }) => {
  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();
  await page
    .locator('[data-region-id="7"] [data-action="block-start"]')
    .click();
  await page.locator('[data-block-name="5"]').fill("Первое отделение");
  await page.locator('[data-block-name="5"]').blur();
  await expect.poll(() => blockStarts(request)).toBe("5,7");
  await expect(page.locator("[data-block-header]")).toHaveCount(2);

  await page.locator('[data-action="reset-all"]').click();

  // A clean sheet means no blocks either: they are part of the arrangement the button undoes.
  await expect.poll(() => blockStarts(request)).toBe("");
  await expect.poll(() => blockNames(request)).toBe("");
  await expect(page.locator("[data-block-header]")).toHaveCount(0);
});
