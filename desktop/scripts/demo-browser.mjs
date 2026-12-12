// Exercise the same in-memory bundle the README starts, including port fallback.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";

function loopbackOrigin(child) {
  return new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error("Demo startup timed out")), 30000);
    child.once("error", reject);
    child.once("close", () => {
      clearTimeout(timer);
      reject(new Error("Demo stopped before printing its URL"));
    });
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      output += chunk;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (url) {
        clearTimeout(timer);
        resolve(new URL(url[0]).origin);
      }
    });
  });
}

test("offline sample links search hits and milestones to the actual records", async () => {
  const child = spawn(process.execPath, ["scripts/demo.mjs"], {
    cwd: new URL("../", import.meta.url),
    stdio: ["ignore", "pipe", "inherit"],
  });
  const stopped = new Promise((resolve) => child.once("close", resolve));
  let browser;
  try {
    const origin = await loopbackOrigin(child);
    browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    });
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
      locale: "en-US",
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      errors.push("Unexpected request to " + url.origin);
      return route.abort();
    });
    const click = (name) => page.getByRole("button", { name }).click();
    const line = (name) => page.getByRole("region", { name }).locator("mark").textContent();

    await page.goto(origin);
    await click("Search sample");
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.getByText(/3 of 3 files matched/).waitFor();
    const shots = process.env.README_SCREENSHOT_DIR;
    if (shots) {
      await mkdir(shots, { recursive: true });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(shots, "studio-sample.png") });
    }

    await click("What changed at 14:04?");
    await click(/releases.log · Line 2/);
    assert.match(await line("releases.log, line 2"), /from 40 to 10/);
    await click("Show latency chart");
    await page.getByText(/Peak 1,860 ms at 14:07 UTC/).waitFor();
    await click("14:07 UTC Peak latency");
    assert.match(await line("checkout-metrics.log, line 1"), /1860 ms at 14:07 UTC/);
    await click("14:10 UTC Rollback");
    assert.match(await line("releases.log, line 4"), /Pool restored to 40/);
    await click("14:12 UTC Recovery");
    assert.match(await line("Incident notes.md, line 3"), /recovered by 14:12 UTC/);
    await page.getByRole("textbox").fill("purple otter");
    await click("Search sample");
    await page.getByText(/No matching passage/).waitFor();
    await click("Reset sample");
    await page.getByText("Sample sources").waitFor();

    await click("Light theme");
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
    await page.setViewportSize({ width: 390, height: 844 });
    await click("How did checkout recover?");
    await click(/Incident notes.md · Line 3/);
    assert.match(await line("Incident notes.md, line 3"), /recovered by 14:12 UTC/);
    assert.equal(
      await page
        .locator(".sample-home, main, section")
        .evaluateAll((elements) => elements.some((el) => el.scrollWidth > el.clientWidth + 1)),
      false,
    );
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.equal(await page.evaluate(() => "__TAURI_INTERNALS__" in window), false);
    await page.reload();
    await page.getByText("Sample sources").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    child.kill();
    await Promise.all([stopped, browser?.close()]);
  }
});
