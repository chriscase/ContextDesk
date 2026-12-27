// Independent, offline-capable browser proof for the real React shell. Run in desktop/.
// Only the named host reads are supplied by fixtures. No Tauri global is installed.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const shots = process.env.STUDIO_SCREENSHOT_DIR;
const media = process.env.README_SCREENSHOT_DIR;
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const sessions = [
  "New chat",
  "GitHub Copilot access",
  "Checkout latency",
  "Pool regression test",
].map((title, index) => {
  const date = "2026-05-0" + (8 - index) + "T13:00:00.000Z";
  return {
    id: "s" + index,
    title,
    archived: false,
    trashed: false,
    pinned: false,
    created_at: date,
    updated_at: date,
    messages:
      index === 0
        ? []
        : [
            {
              id: "m" + index,
              role: "user",
              content: "How do I investigate " + title + "?",
            },
          ],
    linked_corpus_id: index === 2 ? "c1" : null,
  };
});

function hostModule(warn, publicFrame) {
  const reads = {
    hostListChatModels: [
      {
        id: "qwen",
        label: publicFrame ? "Local" : "Qwen",
        selection_key: "local::qwen",
        provider_id: "local",
        provider_label: "Ollama",
        group: "Ollama",
        is_default: !publicFrame,
        tools_enabled: true,
        availability: "discovered",
      },
    ],
    hostGetDefaultChatModel: "local::qwen",
    hostListChatSessions: sessions,
    hostGetIndexStatus: {
      phase: "ready",
      scanned: 1082,
      added: 843,
      bytes_capped: false,
      truncated: false,
    },
    hostPreflight: {
      has_blocking: false,
      items: [
        {
          id: "workspace.roots",
          title: "Workspace",
          detail: "",
          level: "pass",
        },
        {
          id: "provider.ollama",
          title: "Ollama",
          detail: "",
          level: warn ? "warn" : "pass",
        },
      ],
    },
    hostListLogCorpora: [
      { id: "c1", name: "Gateway", eventCount: 205 },
      { id: "c2", name: "Checkout", eventCount: 52 },
    ],
  };
  return [
    'export * from "/src/lib/host.ts?fallback";',
    ...Object.entries(reads).map(
      ([name, value]) =>
        "export const " +
        name +
        " = async () => (" +
        JSON.stringify(value) +
        ");",
    ),
    "export const hostLoadChatSession = async id => (await hostListChatSessions()).find(s=>s.id===id);",
  ].join("\n");
}

async function checkPalette(page, configured) {
  const editor = page.locator(".studio-home textarea").first();
  await editor.focus();
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  const input = dialog.getByRole("combobox");
  const status = dialog.getByRole("status");
  const selected = dialog.getByRole("option", { selected: true });
  const checkTabAfterClick = async () => {
    await status.click();
    await page.keyboard.press("Shift+Tab");
    assert.ok(await input.evaluate((el) => el === document.activeElement));
  };
  await input.waitFor();
  assert.ok(await input.evaluate((el) => el === document.activeElement));
  const options = dialog.getByRole("option");
  assert.equal(await status.innerText(), (await options.count()) + " results");
  await checkTabAfterClick();
  assert.ok(
    await options.evaluateAll((rows) =>
      rows.every((row) => row.getBoundingClientRect().height >= 44),
    ),
  );
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  const issues = () =>
    dialog.evaluate(async (el) =>
      (await window.axe.run(el)).violations.map((v) => v.id),
    );
  assert.deepEqual(await issues(), []);
  if (configured) {
    await input.fill("Checkout latency");
    await dialog
      .getByRole("option", { name: "Checkout latency Resume chat", selected: true })
      .waitFor();
    assert.equal(
      await input.getAttribute("aria-activedescendant"),
      await selected.getAttribute("id"),
    );
    assert.deepEqual(await issues(), []);
  }
  await input.fill("zzzzzzzzzz");
  await input.press("Enter");
  assert.equal(await status.innerText(), "No matches");
  await checkTabAfterClick();
  assert.equal(await options.count(), 0);
  assert.equal(await input.getAttribute("aria-activedescendant"), null);
  assert.deepEqual(await issues(), []);
  await input.fill("Open Tasks");
  assert.equal(await selected.innerText(), "Open Tasks");
  await input.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await editor.evaluate((el) => el === document.activeElement));
  await page.keyboard.press("ControlOrMeta+k");
  await input.waitFor();
  await page.locator(".cmd-palette-overlay").click({ position: { x: 4, y: 4 } });
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await editor.evaluate((el) => el === document.activeElement));
}

test(
  "Home keeps draft and pane identity across keyboard, drawer and theme changes",
  { timeout: 120000 },
  async (t) => {
    process.env.CD_PRIVATE_TEST = "fixture";
    const server = await createServer({
      server: { port: 0, host: "127.0.0.1", hmr: false, open: false },
      envFile: false,
      logLevel: "error",
    });
    t.after(() => server.close());
    assert.equal(server.config.env.CD_PRIVATE_TEST, undefined);
    await server.listen();
    const origin = server.resolvedUrls.local[0];
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    });
    t.after(() => browser.close());
    const errors = [];
    for (const [theme, width, height] of [
      ["dark", 1440, 900],
      ["light", 1060, 820],
      ["forest", 740, 860],
      ["dark", 390, 844],
      ...(media ? [["dark", 1440, 1080]] : []),
    ]) {
      const publicFrame = media && height === 1080;
      const page = await browser.newPage({
        viewport: { width, height },
        locale: "en-US",
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(18000);
      page.on("pageerror", (e) => errors.push(e.message));
      const configured = theme !== "light";
      await page.addInitScript(
        ({ theme, configured }) => {
          localStorage.setItem("cd-studio-home", "1");
          localStorage.setItem("cd-theme", theme);
          localStorage.setItem("cd-pane", "chat");
          if (configured)
            localStorage.setItem(
              "cd-setup",
              JSON.stringify({
                workspaceName: "Engineering",
                workspaceRoots: ["/workspace/engineering"],
                dataDirWritable: true,
                providerKind: "ollama",
                baseUrl: "http://127.0.0.1:11434",
                chatModel: "qwen",
                providerLabel: "Ollama",
                ollamaReachable: true,
                hasApiKey: false,
              }),
            );
        },
        { theme, configured },
      );
      await page.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(origin).origin) {
          errors.push("external request to " + url.origin);
          return route.abort();
        }
        if (
          configured &&
          url.pathname === "/src/lib/host.ts" &&
          !url.searchParams.has("fallback")
        ) {
          return route.fulfill({
            contentType: "text/javascript",
            body: hostModule(theme === "forest", publicFrame),
          });
        }
        return route.continue();
      });
      await page.goto(origin + "?skipStartup=1");
      await page.locator(".studio-home__content").waitFor();
      if (configured)
        await page.locator(".studio-home__cards button").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page
          .locator(".studio-home")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        true,
      );
      await page.addScriptTag({ path: axe });
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run(document.querySelector(".studio-home"))
        ).violations.map((v) => v.id),
      );
      assert.deepEqual(violations, []);
      if (publicFrame) {
        // An unsent, synthetic question in the actual composer. No model calls.
        const editor = page.locator(".studio-home textarea").first();
        await editor.fill(
          "Where do I request GitHub Copilot access? Show me the policy and setup guide.",
        );
        await editor.blur();
        await page.screenshot({ path: join(media, "studio-home.png") });
        await page.close();
        continue;
      }
      if (shots)
        await page.screenshot({
          path: join(
            shots,
            "home-" + (width === 390 ? "compact" : theme) + ".png",
          ),
        });
      await checkPalette(page, configured);
      const toggle = page.locator(".sidebar__collapse");
      if (width < 1120) {
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "true");
        await page.keyboard.press("Escape");
        await page.waitForSelector('.studio-navigation[data-collapsed="true"]');
        assert.ok(await toggle.evaluate((el) => el === document.activeElement));
      }
      if (width === 1440) {
        await page
          .locator(".studio-home__prompts button")
          .first()
          .press("Enter");
        const draft = page.locator(".studio-home textarea").first();
        assert.ok(
          await draft.evaluate(
            (el) => el === document.activeElement && el.value.length > 0,
          ),
        );
        await draft.fill("Retain this draft");
        await page.keyboard.press("Control+k");
        const input = page.locator(".cmd-palette__input");
        await input.fill("Open Tasks");
        await input.press("Enter");
        await page.locator('#pane-tab-todos[aria-selected="true"]').waitFor();
        await page.setViewportSize({ width: 740, height: 860 });
        await page.locator("#pane-tab-chat").click();
        assert.equal(await draft.inputValue(), "Retain this draft");
        await page.locator(".studio-home__cards > button").first().click();
        await page
          .locator(".chat-header")
          .getByText("GitHub Copilot access")
          .waitFor();
      }
      await page.close();
    }
    assert.deepEqual(errors, []);
  },
);
