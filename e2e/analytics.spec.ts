import { test, expect } from "./fixtures";

const beacon = "https://static.cloudflareinsights.com/beacon.min.js";
const token = "a7e93e81440d4194b44ef1a10a2eb8ca";

for (const path of ["/profile/", "/paperboat/"]) {
  test(`analytics loads once across client navigation from ${path}`, async ({ page }) => {
    test.setTimeout(60000);
    await page.route(beacon, (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `document.documentElement.dataset.beaconLoads = String(Number(document.documentElement.dataset.beaconLoads || 0) + 1);`,
      }),
    );
    await page.goto(path);
    const script = page.locator(`script[src="${beacon}"]`);
    await expect(page.locator("html")).toHaveAttribute("data-beacon-loads", "1", {
      timeout: 30000,
    });
    await expect(script).toHaveCount(1);
    await expect(script).toHaveAttribute("type", "module");
    expect(JSON.parse((await script.getAttribute("data-cf-beacon")) ?? "{}")).toEqual({ token });
    await page.getByRole("link", { name: "Terminal", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("link", { name: "Profile", exact: true }).click();
    await expect(page).toHaveURL(/\/profile\//);
    await expect(script).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-beacon-loads", "1", {
      timeout: 30000,
    });
  });
}

test("blocked analytics does not prevent rendering or site navigation", async ({ page }) => {
  await page.route(beacon, (route) => route.abort("blockedbyclient"));
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/profile/");
  await expect(page.getByRole("heading", { name: "Bogdan Tsechoev", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Terminal", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Paperboat", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
