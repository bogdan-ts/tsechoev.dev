import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

for (const theme of ["dark", "light"] as const) {
  test(`read newest output from its beginning and return to prompt (${theme})`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem("portfolio-theme", value), theme);
    await page.goto("/");
    const screen = page.locator(".terminal-screen");
    await expect.poll(() => screen.evaluate((element) => element.scrollTop)).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    const type = page.getByRole("button", { name: "Type a command", exact: true });
    await expect(type).toBeInViewport();
    await type.click();
    await expect(page.getByRole("textbox")).toBeFocused();
    await expect(page.getByRole("textbox")).toBeInViewport();
    await page.getByRole("textbox").fill("help");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText(/Tab completes a matching command/)).toBeInViewport();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page
      .locator(".command-output")
      .last()
      .getByRole("button", { name: "experience", exact: true })
      .click();
    const output = page.locator(".command-output").last();
    await expect(output.getByRole("heading", { name: "Experience", exact: true })).toBeInViewport();
    await expect(output.locator("article").first()).toBeInViewport();
    await page.getByRole("button", { name: "Back to prompt", exact: true }).click();
    await expect(page.getByRole("textbox")).toBeFocused();
    await expect(page.getByRole("textbox")).toBeInViewport();
    await page.getByRole("textbox").fill("pwd");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText("/home/visitor/bogdan", { exact: true })).toBeInViewport();
    await expect(page.getByRole("textbox")).toBeInViewport();
    await page.getByRole("textbox").fill("clear");
    await page.getByRole("textbox").press("Enter");
    await expect.poll(() => screen.evaluate((element) => element.scrollTop)).toBe(0);
    await expect(page.getByRole("button", { name: "Back to prompt", exact: true })).toHaveCount(0);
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
