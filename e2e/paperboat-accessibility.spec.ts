import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

test.use({
  launchOptions: { args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=swiftshader"] },
});

test("Paperboat supports accessible navigation, keyboard controls, drag cursors and reduced motion", async ({
  page,
}, testInfo) => {
  test.setTimeout(180000);
  await page.goto("/paperboat/?seed=8");
  const launch = page.getByRole("button", { name: "Launch boat" });
  await expect(launch).toBeVisible({ timeout: 30000 });
  await expect(
    page
      .getByRole("navigation", { name: "Site version" })
      .getByRole("link", { name: "Paperboat", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const canvas = page.getByRole("img", { name: /A paper boat on an endless stream/ });
  await expect(canvas).toHaveAccessibleDescription(/Left and Right arrow keys/);
  await expect(canvas).toHaveCSS("cursor", "grab");
  await canvas.hover();
  await page.mouse.down();
  await expect(canvas).toHaveCSS("cursor", "grabbing");
  await page.mouse.up();
  await expect(canvas).toHaveCSS("cursor", "grab");
  const angle = await canvas.getAttribute("data-orbit");
  await canvas.focus();
  await canvas.press("ArrowRight");
  expect(await canvas.getAttribute("data-orbit")).not.toBe(angle);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const launchBox = await launch.boundingBox();
  expect(launchBox?.height).toBeGreaterThanOrEqual(56);
  await canvas.focus();
  await canvas.press("Space");
  await canvas.focus();
  await canvas.press("Space");
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
  await canvas.evaluate((el) =>
    el.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", repeat: true, bubbles: true })),
  );
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
  const add = page.getByRole("button", { name: "Add boat", exact: true });
  await add.focus();
  await add.press("Enter");
  await add.press("Enter");
  const third = page.getByRole("button", { name: "Follow boat 3", exact: true });
  await expect(third).toHaveAccessibleDescription(/Position \d of 3/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await third.focus();
  await third.press("Enter");
  await expect(third).toBeFocused();
  await expect(third).toHaveAttribute("aria-pressed", "true");
  const view = await canvas.evaluate((el) => ({
    lat: Number((el as HTMLElement).dataset.viewLateral),
    racers: JSON.parse((el as HTMLElement).dataset.racers ?? "[]") as { lateral: number }[],
  }));
  expect(view.lat).toBeCloseTo(view.racers[2].lateral, 4);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: /Switch to .* theme/ }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("paperboat-a11y.png"), timeout: 90000 });
});

test("Paperboat link works without JavaScript and the header fits at 320px", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 740 },
  });
  const page = await context.newPage();
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Site version" })
    .getByRole("link", { name: "Paperboat", exact: true })
    .click();
  await expect(page).toHaveURL(/\/paperboat\//);
  await expect(page.getByRole("main")).not.toHaveAttribute("aria-busy", "true");
  await expect(page.locator("noscript p")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

test("fullscreen keeps the HUD and disclosures inside the river", async ({ page }, testInfo) => {
  test.setTimeout(120000);
  await page.goto("/paperboat/?seed=8");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  const world = page.getByRole("main");
  await world.evaluate((element) => element.requestFullscreen());
  expect(await page.evaluate(() => document.fullscreenElement?.tagName)).toBe("MAIN");
  await page.getByRole("button", { name: "Launch boat" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByLabel("Music controls", { exact: true }).click();
  await expect(page.getByRole("slider", { name: "Audio volume" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeInViewport();
  await page.getByLabel("Help", { exact: true }).click();
  await expect(page.getByText(/Select a boat to reveal its trash button/)).toBeInViewport();
  await page.getByLabel("Help", { exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("paperboat-fullscreen.png") });
  await page.evaluate(() => document.exitFullscreen());
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeInViewport();
});

test("quiet mode hides everything and restores without resetting the stream", async ({
  page,
}, testInfo) => {
  test.setTimeout(120000);
  await page.goto("/paperboat/?seed=8");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Launch boat" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const world = page.getByRole("main");
  const canvas = world.locator("canvas");
  const racers = await canvas.getAttribute("data-racers");
  await page.getByRole("button", { name: "Hide interface", exact: true }).click();
  await expect(world).toHaveAttribute("data-quiet", "true");
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Paperboat" })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("paperboat-quiet.png") });
  await canvas.press("Escape");
  await expect(world).toHaveAttribute("data-quiet", "false");
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
  expect(await canvas.getAttribute("data-racers")).toBe(racers);
  await page.getByRole("button", { name: "Hide interface", exact: true }).click();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Missing river");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(world).toHaveAttribute("data-quiet", "true");
  if (testInfo.project.name === "mobile") await canvas.tap();
  else await canvas.click();
  await expect(world).toHaveAttribute("data-quiet", "false");
  await expect(page.locator(".site-header")).toBeVisible();
});
