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

test("long history scrolls inside one screen, without menus", async ({ page }) => {
  await page.goto("/");
  const screen = page.locator(".terminal-screen");
  const input = page.getByRole("textbox");
  await expect(page.locator(".terminal-window details")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Type a command|Back to prompt|whoami/ }),
  ).toHaveCount(0);
  for (const command of ["help", "whoami", "experience"]) {
    await input.fill(command);
    await input.press("Enter");
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() => screen.evaluate((e) => Math.abs(e.scrollHeight - e.clientHeight - e.scrollTop)))
      .toBeLessThan(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
    ).toBe(true);
  }
  await expect(page.locator(".terminal-window details")).toHaveCount(0);
  expect(await screen.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
  await screen.hover();
  await page.mouse.wheel(0, -100000);
  await expect.poll(() => screen.evaluate((e) => e.scrollTop)).toBe(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await input.fill("pwd");
  await input.press("Enter");
  await page.setViewportSize({ width: 375, height: 400 });
  await expect(input).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(
    true,
  );
});
