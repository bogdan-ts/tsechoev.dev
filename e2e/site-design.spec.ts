import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

for (const theme of ["dark", "light"] as const) {
  test(`shell input follows output and help has no menus (${theme})`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("portfolio-theme", value), theme);
    await page.goto("/");
    const screen = page.locator(".terminal-screen");
    const input = page.getByRole("textbox");
    await expect(input).toBeInViewport();
    await input.fill("help");
    await input.press("Enter");
    await expect(page.locator(".command-output details")).toHaveCount(0);
    await expect(page.getByText(/Tab completes a matching command/)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await input.fill("experience");
    await input.press("Enter");
    await expect(input).toBeInViewport();
    await expect(input).toBeFocused();
    await expect
      .poll(() => screen.evaluate((e) => Math.abs(e.scrollHeight - e.clientHeight - e.scrollTop)))
      .toBeLessThan(2);
    await input.fill("pwd");
    await input.press("Enter");
    await expect(page.getByText("/home/visitor/bogdan", { exact: true })).toBeInViewport();
    await input.fill("clear");
    await input.press("Enter");
    await expect.poll(() => screen.evaluate((e) => e.scrollTop)).toBe(0);
  });

  test(`profile shortcuts, compact contact and readable navigation (${theme})`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem("portfolio-theme", value), theme);
    await page.goto("/profile/");
    const shortcuts = page.getByRole("navigation", { name: "On this page" });
    await expect(shortcuts.getByRole("link", { name: /Download CV/ })).toBeInViewport();
    await shortcuts.getByRole("link", { name: "Experience", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Experience", exact: true })).toBeInViewport();
    await shortcuts.getByRole("link", { name: "Skills", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Skills", exact: true })).toBeInViewport();
    await shortcuts.getByRole("link", { name: "Contact", exact: true }).click();
    const contact = page.getByRole("region", { name: "Contact", exact: true });
    await expect(
      contact.getByRole("link", { name: "bogdan-tsechoev", exact: true }),
    ).toHaveAttribute("href", "https://www.linkedin.com/in/bogdan-tsechoev/");
    const copy = await contact.getByRole("button", { name: "Copy LinkedIn" }).boundingBox();
    expect(copy?.width).toBeGreaterThanOrEqual(44);
    expect(copy?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page
        .locator(".site-header nav")
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
    ).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test("reduced motion exposes stopped state instead of an unavailable pause action", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/profile/atlas/");
  await expect(page.getByText("Rotation off: reduced motion.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Pause rotation|Resume rotation/ })).toHaveCount(0);
  await expect(page.locator("canvas")).toBeVisible();
});
