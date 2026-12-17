import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

test("CV command downloads PDF and opens Markdown in a new tab", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox").fill("cv");
  await page.getByRole("textbox").press("Enter");
  const output = page.locator(".command-output").last();
  const pending = page.waitForEvent("download");
  await output.getByRole("link", { name: /Download CV PDF/ }).click();
  const download = await pending;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toBe("Bogdan-Tsechoev-CV.pdf");
  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("PDF download did not produce a local file");
  expect((await readFile(downloadPath)).toString().startsWith("%PDF")).toBe(true);
  const opened = page.waitForEvent("popup");
  await output.getByRole("link", { name: "Open Markdown CV in a new tab" }).click();
  const markdown = await opened;
  await expect(markdown).toHaveURL(/\/bogdan-tsechoev-resume\.md$/);
  await expect(markdown.locator("body")).toContainText("# Bogdan Tsechoev");
  await markdown.close();
  await expect(page.getByRole("textbox")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("Simple exposes both CV formats without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/profile/`);
    const shortcuts = page.getByRole("navigation", { name: "On this page" });
    await expect(shortcuts.getByRole("link", { name: /Download CV PDF/ })).toHaveAttribute(
      "href",
      "/bogdan-tsechoev-resume.pdf",
    );
    await expect(
      shortcuts.getByRole("link", { name: "Open Markdown CV in a new tab" }),
    ).toHaveAttribute("href", "/bogdan-tsechoev-resume.md");
    const response = await context.request.get(`${baseURL}/bogdan-tsechoev-resume.md`);
    expect(response.ok()).toBe(true);
    const content = await response.text();
    expect(content.startsWith("# Bogdan Tsechoev")).toBe(true);
    expect(content).toContain("## Professional Experience");
    expect(content).toContain("## Education");
  } finally {
    await context.close();
  }
});
