import { test, expect } from "@playwright/test";
import { open, write } from "./helpers.ts";

test("code on the left, transport and screen over the tracks beside it", async ({
  page,
}) => {
  await open(page);
  await write(page, `setcps(1)\n$: s("bd sd")`);
  const box = async (selector: string) =>
    (await page.locator(selector).boundingBox())!;
  const editor = await box(".editor-pane"),
    tracks = await box(".arrangement"),
    deck = await box(".deck-tape"),
    screen = await box(".display");
  // At the default 1360 px width the code spans the full height on the left.
  expect(deck.x).toBeGreaterThanOrEqual(editor.x + editor.width);
  expect(Math.abs(deck.y - editor.y)).toBeLessThan(2);
  // The transport and the screen share the top row; the tracks sit below them.
  expect(Math.abs(screen.y - deck.y)).toBeLessThan(2);
  expect(screen.x).toBeGreaterThanOrEqual(deck.x + deck.width);
  expect(tracks.y).toBeGreaterThanOrEqual(deck.y + deck.height);
  expect(Math.abs(tracks.x - deck.x)).toBeLessThan(2);
  expect(
    Math.abs(editor.y + editor.height - (tracks.y + tracks.height)),
  ).toBeLessThan(2);
  // The whole studio fits the window; nothing in the deck is cut off.
  const viewport = page.viewportSize()!;
  expect(editor.y + editor.height).toBeLessThanOrEqual(viewport.height);
  const intensity = await box(".intensity");
  expect(intensity.y + intensity.height).toBeLessThanOrEqual(
    deck.y + deck.height,
  );
  await expect(page.locator(".example-list")).toBeHidden();

  // A MacBook-sized window keeps the same arrangement and still fits.
  await page.setViewportSize({ width: 1512, height: 790 });
  const editor1 = await box(".editor-pane"),
    deck1 = await box(".deck-tape"),
    intensity1 = await box(".intensity");
  expect(editor1.y + editor1.height).toBeLessThanOrEqual(790);
  expect(intensity1.y + intensity1.height).toBeLessThanOrEqual(
    deck1.y + deck1.height,
  );

  // Medium widths keep code beside the tracks, with the transport row below.
  await page.setViewportSize({ width: 1100, height: 900 });
  const editor2 = await box(".editor-pane"),
    tracks2 = await box(".arrangement"),
    deck2 = await box(".deck-tape"),
    screen2 = await box(".display");
  expect(tracks2.x).toBeGreaterThanOrEqual(editor2.x + editor2.width);
  expect(deck2.y).toBeGreaterThanOrEqual(editor2.y + editor2.height);
  expect(screen2.x).toBeGreaterThanOrEqual(deck2.x + deck2.width);
});

test("compositions open in a modal from the top bar or with O", async ({
  page,
}) => {
  await open(page);
  await write(page, `setcps(1)\n$: s("bd sd")`);
  const library = page.locator("#library");
  // Each song is listed once, with a button per version of it. The only song, Full
  // Throttle, has a single version, labelled 播放; it is open.
  const songs = page.locator(".song");
  await expect(songs).toHaveCount(1);
  const song = songs.first();
  await expect(song.locator("strong")).toHaveText("Full Throttle");
  await expect(song.locator(".example-kind")).toHaveText("像素科技发布片");
  await expect(song.locator("[data-example]")).toHaveText(["播放"]);
  await expect(page.locator("#library-title")).toHaveText("Full Throttle");
  await expect(page.locator("#filename")).toHaveText("full-throttle.music.js");

  await page.locator("#open-library").click();
  await expect(library).toBeVisible();
  await expect(page.locator(".version.selected")).toBeFocused();
  await expect(page.locator(".version.selected")).toHaveText("播放");
  // Arrow keys move along a song's name and versions, wrapping around; up and down keep
  // the column (with one song, the row wraps onto itself).
  await page.keyboard.press("ArrowLeft");
  await expect(song.locator("[data-song]")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(song.locator("[data-example]")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(song.locator("[data-song]")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(song.locator("[data-song]")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect(song.locator("[data-example]")).toBeFocused();
  // The syntax reference covers the language, and says what pasted code may expect.
  await expect(page.locator(".reference-body h3")).toHaveText([
    "音轨即标签",
    "迷你记法",
    "控制参数",
    "和声",
    "音色",
    "歌曲",
    "粘贴的代码",
  ]);
  await page.keyboard.press("Escape");
  await expect(library).toBeHidden();
  await expect(page.locator("#open-library")).toBeFocused();

  // O opens it from anywhere outside the editor; choosing an example closes it.
  await page.locator(".arrangement").click();
  await page.keyboard.press("o");
  await expect(library).toBeVisible();
  const version = song.locator("[data-example]");
  await expect(version).toHaveAttribute("data-example", "full-throttle");
  await version.click();
  await expect(library).toBeHidden();
  await expect(page.locator("#library-title")).toHaveText("Full Throttle");
  await expect(page.locator("#filename")).toHaveText("full-throttle.music.js");
  await expect(version).toHaveAttribute("aria-pressed", "true");

  // The song's name opens one of its versions at random (here, the only one).
  await page.locator("#open-library").click();
  await song.locator("[data-song]").click();
  await expect(library).toBeHidden();
  await expect(page.locator("#library-title")).toHaveText("Full Throttle");
  await expect(song).toHaveClass(/selected/);

  // Typing o in the editor types; a backdrop click closes the modal.
  await page.locator("#editor").click();
  await page.keyboard.press("o");
  await expect(library).toBeHidden();
  await page.locator("#open-library").click();
  await page.mouse.click(5, 5);
  await expect(library).toBeHidden();
});
