import { test, expect } from "@playwright/test";

test.use({
  launchOptions: { args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=swiftshader"] },
});

test("launch, orbit, pause, cross a waterfall and recycle the stream", async ({
  page,
}, testInfo) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/paperboat/?seed=42");
  const canvas = page.locator("main canvas");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  await expect(canvas).toHaveAttribute("data-chunks", "8");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("paperboat-ready.png") });
  const before = Number(await canvas.getAttribute("data-orbit"));
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Missing canvas bounds");
  if (testInfo.project.name === "mobile") {
    const touch = await page.context().newCDPSession(page);
    const y = box.y + box.height * 0.45;
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width * 0.55, y }],
    });
    for (let i = 1; i <= 14; i++) {
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: box.x + box.width * (0.55 + (0.15 * i) / 14), y }],
      });
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touch.detach();
  } else {
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.45);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.45, { steps: 18 });
    await page.mouse.up();
  }
  expect(Number(await canvas.getAttribute("data-orbit"))).not.toBe(before);
  await page.getByRole("button", { name: "Launch boat" }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-distance")), { timeout: 20000 })
    .toBeGreaterThan(2);
  const meter = page.locator('output[aria-label="Render frames per second"]');
  await expect(meter).toHaveText(/^FPS \d+$/, { timeout: 10000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(meter).toContainText("paused");
  const paused = await canvas.getAttribute("data-distance");
  await page.screenshot({ path: testInfo.outputPath("paperboat-paused.png") });
  await page.waitForTimeout(600);
  expect(await canvas.getAttribute("data-distance")).toBe(paused);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-falls")), { timeout: 120000 })
    .toBeGreaterThanOrEqual(1);
  await expect(canvas).toHaveAttribute("data-chunks", "8");
  expect(Number(await canvas.getAttribute("data-geometries"))).toBeLessThan(80);
  await page.screenshot({ path: testInfo.outputPath("paperboat-running.png") });
  await page.getByRole("button", { name: "New stream" }).click();
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible();
  await expect(canvas).toHaveAttribute("data-distance", "0.000");
  await expect(meter).toContainText("ready");
  await page.getByRole("link", { name: "Simple", exact: true }).click();
  // Software WebGL can flush queued scenery draws during route teardown.
  await expect(page).toHaveURL(/\/simple\//, { timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Bogdan Tsechoev", exact: true })).toBeVisible({
    timeout: 30000,
  });
  await expect(page.locator("main canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("WebGL failure preserves navigation and gives a readable retry", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      contextId: string,
      options?: unknown,
    ) {
      if (contextId.includes("webgl")) return null;
      return getContext.call(this, contextId as "2d", options as CanvasRenderingContext2DSettings);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/paperboat/");
  await expect(page.getByRole("alert").filter({ hasText: "WebGL" })).toContainText("WebGL");
  await expect(page.getByRole("button", { name: "Reload stream" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Terminal", exact: true })).toBeVisible();
});
