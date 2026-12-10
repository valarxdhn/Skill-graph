import assert from "node:assert/strict";
import { chromium } from "playwright-core";

// Run with the same browser tooling as checkStudentLayouts.mjs.
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const touch = width === 390;
    const page = await browser.newPage({ viewport: { width, height: 850 }, hasTouch: touch, isMobile: touch });
    await page.goto(new URL("/learn?topic=recursion", process.argv[2] || "http://localhost:3000").href);
    await page.getByRole("button", { name: "Visualise", exact: true }).click();
    const panel = page.getByRole("region", { name: "Recursion prediction" });
    const button = name => panel.getByRole("button", { name, exact: true });
    async function activate(name) {
      if (touch) await button(name).tap();
      else await button(name).press("Space");
    }

    assert.ok(await button("Advance one step").isDisabled());
    for (const [choice, feedback] of [
      ["fact(3)", "You chose fact(3). fact(1) returns 1"],
      ["fact(2)", "Correct. fact(2) returns 2"],
      ["fact(3)", "Correct. fact(3) returns 6"],
    ]) {
      await activate(choice);
      assert.equal(await button(choice).getAttribute("aria-pressed"), "true");
      await activate("Advance one step");
      assert.ok((await panel.getByRole("status").innerText()).includes(feedback));
    }
    await activate("Try again");
    assert.ok(await button("Advance one step").isDisabled());
    assert.ok(await panel.evaluate(element => element.getBoundingClientRect().right <= innerWidth));
    await page.close();
  }
} finally {
  await browser.close();
}
