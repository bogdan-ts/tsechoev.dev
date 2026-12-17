import { test, expect } from "./fixtures";

for (const viewport of [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 1440, height: 900 },
]) {
  test(`initial terminal fits ${viewport.width}x${viewport.height} without scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.locator(".terminal-screen").evaluate((e) => e.scrollTop)).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("textbox")).toBeInViewport({ ratio: 1 });
    expect(
      await page.locator(".terminal-screen").evaluate((e) => e.scrollHeight <= e.clientHeight + 1),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
    ).toBe(true);
  });
}

test("full command directory opens and closes with the keyboard", async ({ page }) => {
  await page.goto("/");
  const directory = page.locator(".welcome-command-directory");
  const summary = directory.locator("summary");
  await expect(directory).not.toHaveAttribute("open");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(directory).toHaveAttribute("open", "");
  await expect(directory.getByRole("button")).toHaveCount(15);
  await expect(directory.getByRole("button", { name: "atlas", exact: true })).toBeVisible();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(directory).not.toHaveAttribute("open");
  await expect(page.getByRole("textbox")).toBeInViewport({ ratio: 1 });
});
