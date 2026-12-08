// Dirt-Samples and the drum machines pack are opt-in. Pasting code that names their sounds
// adds the line that loads the pack, as one undoable change; typed code gets a warning.
import { test, expect, type Page } from "@playwright/test";
import { code, open, toneWav, write } from "./helpers.ts";

const DIRT_LINE =
  "samples('github:tidalcycles/dirt-samples'); // 合集无统一许可证（部分文件夹有各自的条款）：运行时获取，勿随作品发布";
const MACHINES_LINE =
  "samples('github:geikha/tidal-drum-machines'); // 未公布许可证：运行时获取，勿随作品发布";

// No real network: samples fetched from other hosts get a tone.
test.beforeEach(async ({ page, baseURL }) => {
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) =>
      route.fulfill({
        status: 200,
        headers: { "access-control-allow-origin": "*" },
        body: toneWav(),
      }),
  );
});

/** Pastes `text` at the end of the editor, as the clipboard would. */
async function paste(page: Page, text: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.locator(".cm-content").evaluate((el, text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, text);
}

test("pasted code that names a Dirt-Samples sound gets the line that loads it", async ({
  page,
}) => {
  const errors: string[] = [];
  await open(page, errors);
  await page.locator("#editor").fill("");
  await paste(page, `$: s("arpy*4").note("c e g b")`);
  await expect.poll(() => code(page)).toContain(DIRT_LINE);
  expect(await code(page)).toBe(`${DIRT_LINE}\n$: s("arpy*4").note("c e g b")`);
  await expect(page.locator("#status")).toContainText(
    "已为粘贴的代码添加加载 Dirt-Samples 的语句",
  );
  await expect(page.locator("#compile-state")).toHaveText(
    /^(编译通过|下一处：第 \d+ 小节|自第 \d+ 小节起生效)$/,
  );
  // One undoable change: undo takes the added line away and leaves the pasted code.
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => code(page)).toBe(`$: s("arpy*4").note("c e g b")`);
  expect(errors).toEqual([]);
});

test("typed code gets a warning instead of a line", async ({ page }) => {
  const errors: string[] = [];
  await open(page, errors);
  await write(page, `$: s("arpy*4")`);
  await expect(page.locator("#compile-state")).toHaveText(
    /^(编译通过|下一处：第 \d+ 小节|自第 \d+ 小节起生效)$/,
  );
  expect(await code(page)).toBe(`$: s("arpy*4")`);
  await expect(page.locator("#status")).toContainText(
    `"arpy"是Dirt-Samples中的音色。添加samples('github:tidalcycles/dirt-samples')`,
  );
  expect(errors).toEqual([]);
});

test("a paste adds only the packs it newly needs", async ({ page }) => {
  const errors: string[] = [];
  await open(page, errors);
  // Typed code already needs Dirt-Samples (and warns); pasting code that needs nothing
  // new adds no line.
  await write(page, `$: s("arpy*4")`);
  await paste(page, `\n$: s("hh*8").gain(0.5)`);
  await expect(page.locator("#compile-state")).toHaveText(
    /^(编译通过|下一处：第 \d+ 小节|自第 \d+ 小节起生效)$/,
  );
  await page.waitForTimeout(500);
  expect(await code(page)).toBe(`$: s("arpy*4")\n$: s("hh*8").gain(0.5)`);
  // Pasting a drum-machine bank adds that pack's line only.
  await paste(page, `\n$: s("bd*2").bank("tr909")`);
  await expect
    .poll(() => code(page))
    .toBe(
      `${MACHINES_LINE}\n$: s("arpy*4")\n$: s("hh*8").gain(0.5)\n$: s("bd*2").bank("tr909")`,
    );
  expect(errors).toEqual([]);
});
