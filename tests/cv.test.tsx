import { readFileSync } from "node:fs";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DownloadCv } from "../src/components/commands/cv";

afterEach(cleanup);

it("offers a PDF download and opens the Markdown CV in a separate tab", () => {
  render(<DownloadCv />);
  expect(screen.getByRole("link", { name: /Download CV PDF/ }).getAttribute("href")).toBe(
    "/bogdan-tsechoev-resume.pdf",
  );
  const markdown = screen.getByRole("link", { name: "Open Markdown CV in a new tab" });
  expect(markdown.getAttribute("href")).toBe("/bogdan-tsechoev-resume.md");
  expect(markdown.getAttribute("download")).toBeNull();
  expect(markdown.getAttribute("target")).toBe("_blank");
  expect(markdown.getAttribute("rel")).toBe("noopener noreferrer");
  const content = readFileSync("public/bogdan-tsechoev-resume.md", "utf8");
  expect(content).toMatch(/^# Bogdan Tsechoev\n/);
  for (const section of ["Summary", "Skills", "Professional Experience", "Education"]) {
    expect(content).toContain(`## ${section}`);
  }
  for (const detail of ["1.15M+", "10–15%", "Postgres.ai", "Avanti Pharma", "House VL"]) {
    expect(content).toContain(detail);
  }
});
