import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Run against a local production preview with Chrome and playwright-core available.
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const [route, width, heading] of [
    ["/explore", 375, "h3"], ["/explore", 390, "h3"], ["/learn", 1024, "h3"],
  ]) {
    await page.setViewportSize({ width, height: 850 });
    const response = await page.goto(new URL(route, process.argv[2] || "http://localhost:3000").href);
    assert.equal(response.status(), 200);
    await page.locator("main " + heading).first().waitFor();
    const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(excess <= 1, route + " overflows by " + excess + "px at " + width);
  }
} finally {
  await browser.close();
}
