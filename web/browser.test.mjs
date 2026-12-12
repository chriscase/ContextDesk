// Run after installing Storybook dev dependencies. The real loopback gateway
// receives a synthetic cd-server adapter. Browser access stays on that origin.
import { test } from "node:test";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { join } from "node:path";
import assert from "node:assert/strict";
import { createGateway } from "./server.mjs";

const { chromium } = createRequire(
  new URL("../storybook/package.json", import.meta.url),
)("playwright");

for (const phone of process.env.TEST_HOSTED_COMPANION === "1"
  ? [false, true]
  : [false])
  test(
    (phone ? "Expo companion" : "Browser") +
      " session, workspace boundaries, cited search and logout",
    { timeout: 90000 },
    async (t) => {
      // The gateway validates Host and Origin against its configured port.
      const probe = createServer();
      probe.listen(0, "127.0.0.1");
      await once(probe, "listening");
      const { port } = probe.address();
      probe.close();
      await once(probe, "close");
      const origin = "http://127.0.0.1:" + port,
        upstream = "https://knowledge.example";
      const spaces = ["Engineering", "Company", "Long-term-" + "x".repeat(180)];
      const workspaces = spaces.map((workspace_id, i) => ({
        workspace_id,
        role: i ? "member" : "admin",
      }));
      const hits = [
        {
          path: "/imported/team/Checkout runbook.md",
          start_line: 24,
          end_line: 27,
          score: 0.914,
          excerpt:
            "When checkout requests time out, compare gateway latency and available database connections. Correlate both signals by request ID before restarting a worker.",
        },
        {
          path: "/imported/team/Incident review · inventory.md",
          start_line: 73,
          end_line: 75,
          score: 0.857,
          excerpt:
            "Database connection wait time increased at 14:32 UTC. Checkout requests were the first to cross the gateway timeout.",
        },
        {
          path: "/imported/team/Checkout runbook.md",
          start_line: 60,
          end_line: 61,
          score: 0.7215,
          excerpt:
            "After recovery, verify that the checkout queue has drained and review retry rates for the previous fifteen minutes.",
        },
      ];
      let resolveSlow, sawSlow, errorCode;
      const slow = new Promise((resolve) => {
        resolveSlow = resolve;
      });
      const waiting = new Promise((resolve) => {
        sawSlow = resolve;
      });
      const request = async (path, options) => {
        if (path.endsWith("/health")) {
          assert.equal(options.headers, undefined);
          return Response.json({
            ok: true,
            product: "ContextDesk",
            protocol: "cd.v1",
          });
        }
        if (!new Headers(options?.headers).has("Authorization"))
          return new Response(null, { status: 401 });
        if (errorCode) return new Response(null, { status: errorCode });
        if (path.endsWith("/membership")) return Response.json({ workspaces });
        const { workspace_id, query } = JSON.parse(options.body);
        if (query === "slow") {
          sawSlow();
          await slow;
        }
        if (query === "escaped")
          return Response.json({
            hits: [
              {
                ...hits[0],
                path: "yyy".repeat(140),
                excerpt: "<iframe src='https://example.org'></iframe>",
              },
            ],
          });
        if (query === "none") return Response.json({ hits: [] });
        return Response.json({
          hits:
            workspace_id === "Engineering"
              ? hits
              : [{ ...hits[2], path: "Benefits.md" }],
        });
      };
      const gateway = createGateway({
        origin,
        companion: phone,
        upstream,
        token: "fixture",
        spaces,
        request,
      });
      gateway.server.listen(port, "127.0.0.1");
      await once(gateway.server, "listening");
      t.after(() => {
        resolveSlow();
        gateway.revoke();
        gateway.server.closeAllConnections();
        gateway.server.close();
      });
      const executablePath =
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
      const browser = await chromium.launch({ executablePath });
      t.after(() => browser.close());
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 960 },
        reducedMotion: "reduce",
      });
      const errors = [];
      await ctx.route("**/*", (route) => {
        if (new URL(route.request().url()).origin === origin)
          return route.continue();
        errors.push("Unexpected network access");
        return route.abort();
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (e) => errors.push(e.message));

      page.on("console", (e) => {
        if (e.text().includes("Content Security Policy")) errors.push(e.text());
      });
      const shot = async (name) => {
        if (!process.env.WEB_SCREENSHOT_DIR) return;
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: join(
            process.env.WEB_SCREENSHOT_DIR,
            (phone ? "hosted-" : "web-next-") + name + ".png",
          ),
          fullPage: true,
        });
      };
      const fits = async (width, height = 920) => {
        await page.setViewportSize({ width, height });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          width,
          "width " + width,
        );
      };
      const query = async (word) => {
        await page.fill("#query", word);
        await page.press("#query", "Enter");
      };
      const signIn = async () => {
        await page.fill("#code", gateway.issueCode());
        await page.press("#code", "Enter");
        await page.waitForSelector("#query");
      };
      const clean = async (p) => {
        await p.waitForSelector("#code");
        if (phone && p === page) {
          assert.equal(
            await p.locator("#query,#results,#space,#compare").count(),
            0,
          );
          return;
        }
        assert.equal(await p.inputValue("#query"), "");
        assert.equal(await p.locator("#results").textContent(), "");
        assert.equal(await p.locator("#space").textContent(), "");
        assert.equal(await p.locator("#compare").textContent(), "");
      };
      await page.clock.install();
      if (phone) {
        const root = await ctx.request.get(origin);
        assert.match(await root.text(), /href="\/companion\/"/);
        const entry = await ctx.request.get(origin + "/companion/");
        const policy = entry.headers()["content-security-policy"];
        assert.match(policy, /script-src 'self';/);
        assert.match(policy, /style-src 'self' 'unsafe-inline';/);
        for (const path of [
          "/companion/index.html",
          "/companion/other.js",
          "/metadata.json",
          "/assets/node_modules/unknown.js",
          "/_expo/static/js/web/index-not-in-the-bundle.js",
        ]) {
          assert.equal((await ctx.request.get(origin + path)).status(), 404);
        }
        await fits(390, 844);
      }
      await page.goto(origin + (phone ? "/companion/" : "/"));
      await page.waitForSelector("#code");
      await shot("login");
      await page.fill("#code", "invalid");
      await page.press("#code", "Enter");
      await page.waitForSelector("text=Enter a valid");
      await signIn();
      await shot("empty");
      await query("checkout timeout");
      await page.waitForSelector("#results li");
      assert.equal(await page.locator("#results li").count(), 3);
      assert(
        !(await page.locator("#results").textContent()).includes("/imported/"),
      );
      if (phone) {
        assert.ok(
          !(await page.locator("body").innerText()).includes("Try sample data"),
        );
        await page.getByRole("button", { name: "Use light theme" }).click();
        await shot("light");
        await page.getByRole("button", { name: "Use dark theme" }).click();
      }
      await shot("desktop");
      for (const width of [768, 390, 320]) {
        await fits(width);
        if (width === 390) await shot("mobile");
      }
      await page.click("#sources");
      assert.equal(await page.locator("#results li").count(), 2);
      await page.locator("summary").first().click();
      await page.locator("blockquote").first().waitFor();
      await page.click("#passages");
      assert.equal(await page.locator("#results li").count(), 3);
      await page.selectOption("#compare", "Company");
      assert.equal(await page.inputValue("#query"), "");
      assert.equal(await page.locator("#results li").count(), 0);
      await query("checkout timeout");
      await page.waitForSelector("text=Benefits.md");
      assert.equal(await page.locator("#results li").count(), 4);
      assert.match(
        await page.locator("#status").innerText(),
        /Engineering · 3 passages.*Company · 1 passage/,
      );
      await fits(320);
      await fits(phone ? 390 : 1440);
      await shot("compare");
      await page.selectOption("#compare", "");
      await query("none");
      await page.waitForSelector("text=No matches.");
      await query("slow");
      await Promise.race([
        waiting,
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("slow request missing")),
            10000,
          ).unref(),
        ),
      ]);
      const aborted = page.waitForEvent(
        "requestfailed",
        (request) => request.url() === origin + "/api/search",
      );
      await page.selectOption("#space", "Company");
      await aborted;
      assert.equal(await page.inputValue("#query"), "");
      await query("checkout timeout");
      await page.waitForSelector("text=Benefits.md");
      resolveSlow();
      assert.equal(await page.locator("#results li").count(), 1);
      await page.selectOption("#space", spaces[2]);
      await query("escaped");
      await page.waitForSelector("#results li");
      assert.equal(await page.locator("iframe").count(), 0);
      for (const width of [320, 390, 768, 940, 1440]) await fits(width);
      errorCode = 429;
      await query("retry");
      await page.waitForSelector("text=The server is unavailable.");
      errorCode = 0;
      await page.selectOption("#space", "Engineering");
      await query("checkout timeout");
      await page.waitForSelector("#results li");
      const other = await ctx.newPage();
      await other.goto(origin);
      await other.waitForSelector("#query");
      await other.click("#logout");
      await clean(page);
      await clean(other);
      await other.close();
      await signIn();
      const second = await ctx.newPage();
      await second.goto(origin);
      await second.waitForSelector("#query");
      errorCode = 403;
      await query("denied");
      await clean(page);
      await clean(second);
      await second.close();
      errorCode = 0;
      await signIn();
      await query("new");
      await page.waitForSelector("#results li");
      await page.evaluate(() =>
        window.dispatchEvent(new PageTransitionEvent("pagehide")),
      );
      if (phone) assert.equal(await page.locator("#results").count(), 0);
      else assert.equal(await page.locator("#results").textContent(), "");
      await page.evaluate(() =>
        window.dispatchEvent(
          new PageTransitionEvent("pageshow", { persisted: true }),
        ),
      );
      await page.waitForSelector("#query");

      await query("private");
      await page.waitForSelector("#results li");
      gateway.issueCode();
      await page.clock.fastForward(21000);
      await clean(page);
      await signIn();
      await query("scope");
      await page.waitForSelector("#results li");
      workspaces.pop();
      await page.clock.fastForward(21000);
      await clean(page);
      // Without a channel, a replacement cookie cannot grant a resumed tab
      // access to a different generation, including a back/forward restoration.
      await page.addInitScript(() => {
        Object.defineProperty(window, "BroadcastChannel", { value: undefined });
      });
      await page.reload();
      const replaceCookie = async () => {
        const res = await ctx.request.post(origin + "/api/session", {
          data: { code: gateway.issueCode() },
          headers: { Origin: origin, "X-ContextDesk": "web" },
        });
        assert.equal(res.status(), 200);
      };
      await signIn();
      await replaceCookie();
      await page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
      await clean(page);
      await signIn();
      await page.evaluate(() =>
        window.dispatchEvent(
          new PageTransitionEvent("pagehide", { persisted: true }),
        ),
      );
      await replaceCookie();
      await page.evaluate(() =>
        window.dispatchEvent(
          new PageTransitionEvent("pageshow", { persisted: true }),
        ),
      );
      await clean(page);
      await signIn();
      // Start logout and suspend the page in the same browser task. Clearing
      // private DOM content must not cancel the server-side revocation.
      const logout = page.waitForResponse(origin + "/api/logout");
      await page.evaluate(() => {
        document.querySelector("#logout").click();
        window.dispatchEvent(
          new PageTransitionEvent("pagehide", { persisted: true }),
        );
      });
      assert.equal((await logout).status(), 204);
      const check = await ctx.request.get(origin + "/api/session", {
        headers: { "X-ContextDesk": "web" },
      });
      assert.equal(check.status(), 401);
      await page.reload();
      await signIn();
      await page.clock.fastForward(31 * 60 * 1000);
      await clean(page);
      assert.deepEqual(errors, []);
    },
  );
