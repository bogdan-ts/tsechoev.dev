import { test, expect } from "./fixtures";
test("renders a new three-dimensional garden and resets its seed", async ({ page }) => {
  await page.goto("/rain-garden/?seed=42");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-renderer", "three");
  await expect(canvas).toHaveAttribute("data-seed", "42");
  await page.getByRole("button", { name: "New map" }).click();
  await expect(canvas).not.toHaveAttribute("data-seed", "42");
  const seed = await canvas.getAttribute("data-seed");
  const box = await canvas.boundingBox();
  if (!box || !seed) throw Error("Missing terrain");
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6);
  await page.mouse.up();
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(canvas).toHaveAttribute("data-seed", seed);
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
});
