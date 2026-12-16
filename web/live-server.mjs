// Opt-in integration check. All credentials and documents are created here.
// This never reads an operator's existing server, shell environment or index.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createGateway } from "./server.mjs";
import { setup } from "./setup.mjs";

const { chromium } = createRequire(
  new URL("../storybook/package.json", import.meta.url),
)("playwright");

async function port() {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const address = probe.address();
  probe.close();
  await once(probe, "close");
  return address.port;
}

async function ready(child, upstream) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null || child.signalCode)
      throw new Error("The isolated cd-server exited during setup.");
    try {
      const r = await fetch(upstream + "/health", {
        redirect: "error",
        signal: AbortSignal.timeout(500),
      });
      if (r.ok && (await r.json()).protocol === "cd.v1") return;
    } catch {
      // Allow the process to finish building its startup index.
    }
    await delay(100);
  }
  throw new Error("Timed out waiting for the isolated cd-server.");
}

test(
  "reviewed setup → cd-server → web and companion share a cited result",
  { timeout: 60000 },
  async (t) => {
    const binary = await realpath(
      process.env.CONTEXTDESK_TEST_SERVER ||
        fileURLToPath(new URL("../target/debug/cd-server", import.meta.url)),
    );
    const root = await mkdtemp(join(tmpdir(), "contextdesk-web-test-"));
    let child, gateway, browser;
    async function stopHost() {
      if (child?.pid && child.exitCode === null && !child.signalCode) {
        const closed = once(child, "close");
        child.kill();
        await closed;
      }
    }
    t.after(async () => {
      gateway?.revoke();
      gateway?.server.closeAllConnections();
      gateway?.server.close();
      await stopHost();
      await browser?.close();
      await rm(root, { recursive: true, force: true });
    });

    const docs = join(root, "notes"),
      state = join(root, "private");
    await mkdir(docs);
    await writeFile(
      join(docs, "Checklist.md"),
      "Check heliotrope before the next release.\n",
    );
    const address = "127.0.0.1:" + (await port()),
      upstream = "http://" + address;
    async function startHost(dir) {
      const args = ["--root", docs, "--dir", dir];
      const id = setup(args).match(/--confirm ([0-9a-f]{64})$/)?.[1];
      assert.ok(id);
      setup([...args, "--confirm", id]);
      child = spawn(
        binary,
        [
          "--bind",
          address,
          "--config",
          join(dir, "server.toml"),
          "--data-dir",
          join(dir, "state"),
        ],
        {
          cwd: root,
          env: { HOME: root, XDG_CONFIG_HOME: root, XDG_DATA_HOME: root },
          stdio: "ignore",
        },
      );
      await once(child, "spawn");
      await ready(child, upstream);
    }
    await startHost(state);
    const token = (await readFile(join(state, "member.token"), "utf8")).trim();
    const clientPort = await port(),
      origin = "http://127.0.0.1:" + clientPort;
    gateway = createGateway({
      origin,
      upstream,
      token,
      spaces: ["personal"],
      companion: true,
    });
    gateway.server.listen(clientPort, "127.0.0.1");
    await once(gateway.server, "listening");

    browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    });
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", () => errors.push("page exception"));
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin !== origin) {
        errors.push("off-origin request");
        return route.abort();
      }
      return route.continue();
    });
    const search = async () => {
      await page.fill("#query", "heliotrope");
      await page.press("#query", "Enter");
      const result = page.locator("#results li").first();
      await result.waitFor();
      assert.ok((await result.innerText()).includes("Checklist.md"));
      assert.ok((await result.innerText()).includes("before the next release"));
      assert.match(await result.innerText(), /[Ll]ines? 1\b/);
      const content = await page.content();
      assert.ok(!content.includes(token) && !content.includes(root));
    };
    await page.goto(origin);
    await page.fill("#code", gateway.issueCode());
    await page.press("#code", "Enter");
    await search();
    await page.click('a[href="/companion/"]');
    await page.setViewportSize({ width: 390, height: 844 });
    await search();
    const logout = page.waitForResponse(origin + "/api/logout");
    await page.click("#logout");
    assert.equal((await logout).status(), 204);
    await page.goto(origin);
    await page.waitForSelector("#code");
    // Replacing the server key at the same origin invalidates the old
    // browser view on the next check, even if its local cookie has time left.
    await page.fill("#code", gateway.issueCode());
    await page.press("#code", "Enter");
    await search();
    await stopHost();
    await startHost(join(root, "replacement"));
    const watch = page.waitForResponse(origin + "/api/watch");
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    assert.ok([401, 403].includes((await watch).status()));
    await page.waitForSelector("#code");
    assert.equal(await page.inputValue("#query"), "");
    assert.ok(!(await page.content()).includes("Checklist.md"));
    assert.deepEqual(errors, []);
  },
);
