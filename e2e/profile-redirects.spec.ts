import { test, expect } from "./fixtures";

for (const [legacy, canonical] of [
  ["/simple/", "/profile/"],
  ["/simple/atlas/", "/profile/atlas/"],
  ["/simple/travel/", "/profile/atlas/"],
] as const) {
  test(`legacy ${legacy} redirects without JavaScript`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
      const page = await context.newPage();
      await page.goto(`${baseURL}${legacy}`);
      await expect(page).toHaveURL(`${baseURL}${canonical}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        canonical.includes("atlas") ? "Atlas" : "Bogdan Tsechoev",
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        `https://tsechoev.dev${canonical.split("#")[0]}`,
      );
    } finally {
      await context.close();
    }
  });
}

test("sitemap contains only canonical profile routes", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  const xml = await response.text();
  expect(xml).toContain("https://tsechoev.dev/profile/");
  expect(xml).toContain("https://tsechoev.dev/profile/atlas/");
  expect(xml).not.toContain("/simple/");
});

test("legacy profile preserves query and section with JavaScript", async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/simple/?source=legacy#experience`);
  await expect(page).toHaveURL(`${baseURL}/profile/?source=legacy#experience`);
  await expect(page.getByRole("heading", { name: "Experience", exact: true })).toBeInViewport();
});
