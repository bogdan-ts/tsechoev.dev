import { test as base } from "@playwright/test";
export { expect, type Page } from "@playwright/test";

// Keep CI deterministic and never send synthetic visits to the owner's dashboard.
// Analytics specs override this context route with their own page-level probes.
export const test = base.extend<{ analyticsIsolation: void }>({
  analyticsIsolation: [
    async ({ context }, use) => {
      await context.route("https://static.cloudflareinsights.com/beacon.min.js", (route) =>
        route.fulfill({ contentType: "application/javascript", body: "export {};" }),
      );
      await use();
    },
    { auto: true },
  ],
});
