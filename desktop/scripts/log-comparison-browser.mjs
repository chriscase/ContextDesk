// Exercise the real merged log view with deterministic, in-memory host reads.
// Run from desktop/ with node --test scripts/log-comparison-browser.mjs.
// Set README_SCREENSHOT_DIR to capture an image for publication review.
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { createServer } from "vite";

const labels = ["API gateway", "Payments"];
const sources = ["gateway.jsonl", "payments.log"];
const lanes = sources.map((source, i) => ({
  id: "lane-" + i,
  label: labels[i],
  sources: [source],
}));
const ts = Date.parse("2026-06-10T14:32:02.000Z") / 1000;
const rows = sources.map((source, i) =>
  Array.from({ length: 60 }, (_, k) => ({
    seq: k * 2 + i,
    ts: ts - 6 + k + (i ? 0.104 : 0.481),
    timeQuality: "wall",
    timestampProvenance: "explicit_wall_clock",
    level: k === 6 ? "error" : k % 11 === 2 ? "warn" : "info",
    service: i ? "payments" : "gateway",
    host: null,
    templateId: (k % 3) + 1,
    traceId: k === 6 ? "8fa21d" : null,
    message:
      k === 6
        ? i
          ? "Pool exhausted · 40/40 active connections"
          : "HTTP 504 · upstream timeout · /v1/checkout"
        : k % 11 === 2
          ? "Retrying after 80 ms"
          : (i
              ? [
                  "Connection returned to pool",
                  "Authorization complete",
                  "Waiting for gateway response",
                ]
              : [
                  "POST /checkout · 201 Created",
                  "GET /session · 200 OK",
                  "GET /health · 200 OK",
                ])[k % 3],
    source,
  })),
);
const counts = Array.from({ length: 60 }, () => 2);
const summary = {
  timeQuality: "wall",
  spanFrom: ts - 6,
  spanTo: ts + 54,
  bucketWidth: 1,
  bucketCount: 60,
  totalMatched: 120,
  counts,
  buckets: counts.map((count, k) => ({
    count,
    index: k,
    start: ts + k - 6,
    end: ts + k - 5,
    representativeSeq: k * 2,
  })),
  severitySeries: ["error", "warn", "info", "debug", "other"].map(
    (severity) => ({
      severity,
      counts: rows[0].map((e) => (e.level === severity ? 2 : 0)),
    }),
  ),
  lanes: lanes.map((l, i) => ({
    laneIndex: i,
    sourceCount: 1,
    timeQuality: "wall",
    totalMatched: 60,
    counts: counts.map(() => 1),
  })),
};

const fixture = {
  hostGetLogCorpus: {
    id: "c1",
    name: "Checkout latency · 10 Jun",
    eventCount: 120,
    templateCount: 3,
    engine: "duckdb",
    createdAt: ts,
    stats: null,
    topTemplates: [],
    sourceLabel: null,
    embedding: {
      state: "keyword_only",
      modelId: null,
      embeddedTemplates: 0,
      totalTemplates: 3,
    },
  },
  hostLogCountEvents: { totalMatched: 60 },
  hostLogFacets: {
    sources: { "gateway.jsonl": 60, "payments.log": 60 },
    levels: { error: 2, warn: 12, info: 106 },
    services: { gateway: 60, payments: 60 },
    hosts: {},
    timeQuality: "wall",
    wallEventCount: 120,
    orderOnlyEventCount: 0,
  },
  hostLogSourceCatalog: {
    sources: sources.map((source) => ({ source, eventCount: 60 })),
    totalMatched: 2,
    nextCursor: null,
  },
  hostLogSharedTimelineSummary: summary,
};
const host = [
  'export * from "/src/lib/host.ts?fallback";',
  ...Object.entries(fixture).map(
    ([name, value]) =>
      "export const " +
      name +
      " = async () => (" +
      JSON.stringify(value) +
      ");",
  ),
  'export const hostLoadLogOperationalMetricsAttachment = async () => {throw {code:"missing"}};',
  "const rows = " + JSON.stringify(rows) + ";",
  'export const hostLogQueryEventRows = async (_, query) => ({events:rows[query.sources?.[0] === "payments.log" ? 1 : 0],timeQuality:"wall",nextCursor:null,nextTs:null,prevCursor:null,prevTs:null});',
].join("\n");

test(
  "compare two synthetic errors in the merged Log Explorer and verify the trace and clock caveat",
  { timeout: 90000 },
  async (t) => {
    const server = await createServer({
      server: { port: 0, host: "127.0.0.1", hmr: false, open: false },
      envFile: false,
      logLevel: "error",
    });
    t.after(() => server.close());
    await server.listen();
    const origin = new URL(server.resolvedUrls.local[0]).origin;
    const browser = await chromium.launch({
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    });
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 1440, height: 956 },
      locale: "en-US",
      timezoneId: "UTC",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(22000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        errors.push("external request");
        return route.abort();
      }
      if (
        url.pathname === "/src/lib/host.ts" &&
        !url.searchParams.has("fallback")
      ) {
        return route.fulfill({ contentType: "text/javascript", body: host });
      }
      return route.continue();
    });
    await page.addInitScript((lanes) => {
      localStorage.setItem(
        "contextdesk.logExplorer.lanes.v1:c1",
        JSON.stringify(lanes),
      );
      localStorage.setItem(
        "contextdesk.logExplorer.visibleLaneCount.v1:c1",
        "2",
      );
      localStorage.setItem("cd-theme", "dark");
    }, lanes);

    await page.goto(origin + "/?window=log-explorer&corpus=c1");
    const button = (name) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    await button(/^Collapse .*rail$/i).click();
    await button("Next loaded error").click();
    await button(/Compare with #/).click();
    await button("Merged").click();
    await page.getByText("377 ms apart", { exact: true }).waitFor();
    await page.getByText(/Clock skew is unknown/).waitFor();
    await page.getByText(/Same trace ID.*8fa21d/).waitFor();
    const text = await page.locator("body").innerText();
    assert.match(text, /Pool exhausted/);
    assert.match(text, /HTTP 504/);
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    if (process.env.README_SCREENSHOT_DIR) {
      await page.screenshot({
        path: join(process.env.README_SCREENSHOT_DIR, "studio-logs.png"),
      });
    }
  },
);
