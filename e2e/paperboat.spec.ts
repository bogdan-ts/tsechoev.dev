import { test, expect } from "./fixtures";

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
  await expect(meter).toHaveCount(0);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const paused = await canvas.getAttribute("data-distance");
  await page.waitForTimeout(600);
  expect(await canvas.getAttribute("data-distance")).toBe(paused);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-falls")), { timeout: 120000 })
    .toBeGreaterThanOrEqual(1);
  await expect(canvas).toHaveAttribute("data-chunks", "8");
  expect(Number(await canvas.getAttribute("data-geometries"))).toBeLessThan(80);
  await page.getByRole("button", { name: "New stream" }).click();
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible();
  await expect(canvas).toHaveAttribute("data-distance", "0.000");
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  // Software WebGL can flush queued scenery draws during route teardown.
  await expect(page).toHaveURL(/\/profile\//, { timeout: 30000 });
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

test("three boats race, share pause, can be followed and reset", async ({ page }, testInfo) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/paperboat/?seed=8");
  const canvas = page.locator("main canvas");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  await expect(canvas).toHaveAttribute("data-boats", "1");
  await page.getByRole("button", { name: "Launch boat" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-boats", "3");
  await expect(page.getByRole("button", { name: "Add boat", exact: true })).toHaveCount(0);
  const pauseBox = await page.getByRole("button", { name: "Resume", exact: true }).boundingBox();
  const resetBox = await page
    .getByRole("button", { name: "New stream", exact: true })
    .boundingBox();
  if (!pauseBox || !resetBox) throw new Error("Missing race controls");
  expect(Math.abs(pauseBox.y - resetBox.y)).toBeLessThan(3);
  expect(resetBox.x - (pauseBox.x + pauseBox.width)).toBeLessThan(20);
  let paused = await canvas.getAttribute("data-racers");
  await page.waitForTimeout(500);
  expect(await canvas.getAttribute("data-racers")).toBe(paused);
  await page.getByRole("button", { name: "Follow boat 3", exact: true }).click();
  await expect(page.getByRole("button", { name: "Follow boat 3", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const survivor = JSON.parse((await canvas.getAttribute("data-racers")) ?? "[]")[0];
  await expect(page.getByRole("button", { name: "Remove boat 2", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Follow boat 2", exact: true }).click();
  await page.getByRole("button", { name: "Remove boat 2", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-boats", "2");
  expect(JSON.parse((await canvas.getAttribute("data-racers")) ?? "[]")[0]).toEqual(survivor);
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Follow boat 3", exact: true }).click();
  await expect(page.getByRole("button", { name: "Follow boat 3", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByRole("button", { name: "Remove boat 3", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-boats", "2");
  await expect(page.getByRole("button", { name: "Follow leader", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Follow boat 1", exact: true }).click();
  await page.getByRole("button", { name: "Remove boat 1", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-boats", "1");
  await expect(page.getByRole("button", { name: /^Remove boat/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByLabel("Music controls", { exact: true }).click();
  await expect(page.getByRole("slider", { name: "Audio volume" })).toBeVisible();
  await page.getByLabel("Help", { exact: true }).click();
  await expect(page.getByRole("slider", { name: "Audio volume" })).toHaveCount(0);
  await expect(page.getByText(/Select a boat to reveal its trash button/)).toBeVisible();
  await page.getByLabel("Help", { exact: true }).click();

  await expect(page.getByText("Drag to look around", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Follow boat 2", exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("paperboat-polish.png") });
  await page.getByRole("button", { name: "Follow leader", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  paused = await canvas.getAttribute("data-racers");
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect.poll(() => canvas.getAttribute("data-racers"), { timeout: 20000 }).not.toBe(paused);
  await page.getByRole("button", { name: "New stream", exact: true }).click();
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible();
  await expect(canvas).toHaveAttribute("data-boats", "1");
  await expect(page.getByRole("navigation", { name: "Boat race" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("audio player mixes a quiet stream, stays independent of race pause and controls volume", async ({
  page,
}) => {
  test.setTimeout(180000);
  let requests = 0;
  await page.route("https://lofi.radio/songs/*.mp3", async (route) => {
    requests++;
    await route.fulfill({ path: "public/audio/intro.mp3", contentType: "audio/mpeg" });
  });
  await page.addInitScript(() => {
    const host = window as Window & { radio?: HTMLMediaElement; waterGains?: number[] };
    host.waterGains = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.startsWith("https://lofi.radio/")) host.radio = this;
      return play.call(this);
    };
    const target = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (value, start, constant) {
      host.waterGains?.push(value);
      return target.call(this, value, start, constant);
    };
  });
  await page.goto("/paperboat/?seed=8");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  expect(requests).toBe(0);
  await expect(page.getByRole("slider", { name: "Audio volume" })).toHaveCount(0);
  await page.getByLabel("Music controls", { exact: true }).click();
  await page.getByRole("button", { name: "Play audio", exact: true }).click();
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as Window & { radio?: HTMLMediaElement }).radio?.currentTime ?? 0,
        ),
      { timeout: 30000 },
    )
    .toBeGreaterThan(0.1);
  expect(requests).toBeGreaterThan(0);
  const gains = await page.evaluate(
    () => (window as Window & { waterGains?: number[] }).waterGains ?? [],
  );
  expect(gains.some((value) => value > 0)).toBe(true);
  expect(Math.max(...gains)).toBeLessThanOrEqual(0.021);
  await page.getByRole("button", { name: "Launch boat" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.paused),
    )
    .toBe(false);
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.paused),
    )
    .toBe(false);
  await page.getByRole("slider", { name: "Audio volume" }).focus();
  await page.getByRole("slider", { name: "Audio volume" }).press("Home");
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.volume),
    )
    .toBe(0);
  await page.getByRole("slider", { name: "Audio volume" }).press("End");
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.volume),
    )
    .toBe(0.4);
  const source = await page.evaluate(
    () => (window as Window & { radio?: HTMLMediaElement }).radio?.src,
  );
  await page.getByRole("button", { name: "Pause audio", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.paused),
    )
    .toBe(true);
  const pausedTime = await page.evaluate(
    () => (window as Window & { radio?: HTMLMediaElement }).radio?.currentTime ?? 0,
  );
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(
      () => (window as Window & { radio?: HTMLMediaElement }).radio?.currentTime ?? 0,
    ),
  ).toBeCloseTo(pausedTime, 1);
  await page.getByRole("button", { name: "Play audio", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.paused),
    )
    .toBe(false);
  expect(
    await page.evaluate(() => (window as Window & { radio?: HTMLMediaElement }).radio?.src),
  ).toBe(source);
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await expect(page).toHaveURL(/\/profile\//, { timeout: 30000 });
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as Window & { radio?: HTMLMediaElement }).radio?.getAttribute("src") ?? null,
        ),
      { timeout: 30000 },
    )
    .toBe(null);
});

test("boat follow glides on pause without advancing the race", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/paperboat/?seed=8");
  await page.getByRole("button", { name: "Launch boat" }).click({ timeout: 30000 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Add boat", exact: true }).click();
  const canvas = page.locator("main canvas");
  const racers = await canvas.getAttribute("data-racers");
  const before = Number(await canvas.getAttribute("data-view-lateral"));
  const unchangedAtSelection = await page.evaluate(() => {
    const canvas = document.querySelector("main canvas") as HTMLCanvasElement;
    const before = [canvas.dataset.viewDistance, canvas.dataset.viewLateral];
    (document.querySelector('[aria-label="Follow boat 2"]') as HTMLButtonElement).click();
    return before[0] === canvas.dataset.viewDistance && before[1] === canvas.dataset.viewLateral;
  });
  expect(unchangedAtSelection).toBe(true);
  await expect
    .poll(async () => Math.abs(Number(await canvas.getAttribute("data-view-lateral")) - before), {
      timeout: 20000,
    })
    .toBeGreaterThan(0.05);
  await page.waitForTimeout(1500);
  expect(await canvas.getAttribute("data-racers")).toBe(racers);
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Missing river canvas");
  const angle = Number(await canvas.getAttribute("data-orbit"));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(box.x + box.width / 2 + i * 12, box.y + box.height / 2);
    await page.waitForTimeout(30);
  }
  await page.mouse.up();
  expect(Math.abs(Number(await canvas.getAttribute("data-orbit")) - angle)).toBeGreaterThan(0.15);
});

test("orbit ignores secondary touches and right clicks", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/paperboat/?seed=8");
  await expect(page.getByRole("button", { name: "Launch boat" })).toBeVisible({ timeout: 30000 });
  const result = await page.locator("main canvas").evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    // Synthetic events exercise pointer ownership without requesting native capture.
    canvas.setPointerCapture = () => {};
    const send = (type: string, id: number, x: number, primary: boolean, button = 0) =>
      canvas.dispatchEvent(
        new PointerEvent(type, { pointerId: id, clientX: x, isPrimary: primary, button }),
      );
    const initial = canvas.dataset.orbit;
    send("pointerdown", 7, 100, true, 2);
    send("pointermove", 7, 130, true, 2);
    const right = canvas.dataset.orbit;
    send("pointerup", 7, 130, true, 2);
    send("pointerdown", 1, 100, true);
    send("pointerdown", 2, 200, false);
    send("pointermove", 2, 230, false);
    send("pointerup", 2, 230, false);
    const secondary = canvas.dataset.orbit;
    send("pointermove", 1, 130, true);
    const primary = canvas.dataset.orbit;
    send("pointerup", 1, 130, true);
    return { initial, right, secondary, primary };
  });
  expect(result.right).toBe(result.initial);
  expect(result.secondary).toBe(result.initial);
  expect(result.primary).not.toBe(result.initial);
  await expect(page.locator('output[aria-label="Render frames per second"]')).toHaveCount(0);
});
