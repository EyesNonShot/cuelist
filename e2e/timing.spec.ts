import { type APIRequestContext, expect, test } from "@playwright/test";
import { formatDuration } from "../src/format";
import { mockState, reset } from "./helpers";

const editToggle = 'label[data-action="edit"]';

interface Song {
  id: number;
  start: number;
  end: number;
}

const length = (songs: Song[]) =>
  songs.reduce((total, song) => total + (song.end - song.start), 0);

/** The songs as the app has them: in the programme, which starts in the order of the project when nothing was moved. */
async function songs(request: APIRequestContext): Promise<Song[]> {
  const { regions } = await mockState(request);
  return [...regions].sort((a, b) => a.id - b.id);
}

test.beforeEach(async ({ page, request }) => {
  await reset(request);
  await page.goto("/");
  await expect(page.locator("[data-region-id]")).toHaveCount(18);
});

test("the setlist header adds every song up", async ({ page, request }) => {
  const total = length(await songs(request));

  await expect(page.locator("main h2")).toContainText("18 songs");
  await expect(page.locator("main h2")).toContainText(formatDuration(total));
});

test("a song switched off is taken out of the total", async ({
  page,
  request,
}) => {
  const list = await songs(request);
  const longest = list.reduce((a, b) =>
    b.end - b.start > a.end - a.start ? b : a,
  );
  const rest = length(list.filter((song) => song.id !== longest.id));

  await page.locator(editToggle).click();
  await page
    .locator(`[data-region-id="${longest.id}"] [data-action="toggle-song"]`)
    .click();

  await expect(page.locator("main h2")).toContainText("17 songs");
  await expect(page.locator("main h2")).toContainText(formatDuration(rest));
});

test("a block shows what its own songs add up to", async ({
  page,
  request,
}) => {
  const list = await songs(request);
  // A block that starts at song 5 runs to the end of the programme.
  const inside = length(list.filter((song) => song.id >= 5));

  await page.locator(editToggle).click();
  await page
    .locator('[data-region-id="5"] [data-action="block-start"]')
    .click();

  await expect(page.locator("[data-block-header]")).toContainText(
    formatDuration(inside),
  );
  // The block is part of the programme, not a thing beside it.
  await expect(page.locator("main h2")).toContainText(
    formatDuration(length(list)),
  );
});

test("a programme past an hour is written with hours", () => {
  expect(formatDuration(125)).toBe("2:05");
  expect(formatDuration(3600)).toBe("1:00:00");
  expect(formatDuration(3661)).toBe("1:01:01");
  expect(formatDuration(0)).toBe("0:00");
});
