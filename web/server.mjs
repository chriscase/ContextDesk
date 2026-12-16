// Single-operator browser gateway. Only the configured cd-server receives
// the upstream token. The browser gets a revocable, read-only session.
import { loadCompanion } from "./companion.mjs";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile, readFileSync } from "node:fs";
import { promisify } from "node:util";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline";

const load = promisify(readFile);
const publicRoot = new URL("./public/", import.meta.url);
const membershipPath = "/v1/sync/membership";
const codeLifetime = 5 * 60_000;
const sessionLifetime = 30 * 60_000;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

class Failure extends Error {
  constructor(status) {
    super("Request unavailable");
    this.status = status;
  }
}

function checkedOrigin(value) {
  if (!URL.canParse(value)) throw new Error("Missing or invalid server origin");
  const url = new URL(value);
  if (
    url.origin !== value ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && url.hostname === "127.0.0.1"))
  ) {
    throw new Error("Use a canonical HTTPS origin, or HTTP on 127.0.0.1 only");
  }
  return url;
}

function productTitle() {
  const toml = readFileSync(
    new URL("../branding.toml", import.meta.url),
    "utf8",
  );
  const product = toml.split(/^\[product\]\s*$/m)[1]?.split(/^\[/m)[0];
  const name = product?.match(/^name\s*=\s*("(?:[^"\\]|\\.)*")\s*$/m)?.[1];
  if (!name) throw new Error("Missing product name in branding.toml");
  return JSON.parse(name);
}

function escapeTitle(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function readJson(stream, limit, status) {
  const buffers = [];
  let total = 0;
  for await (const part of stream) {
    total += part.byteLength;
    if (total > limit) throw new Failure(status);
    buffers.push(part);
  }
  try {
    const value = JSON.parse(Buffer.concat(buffers).toString("utf8"));
    if (value && typeof value === "object" && !Array.isArray(value))
      return value;
  } catch {
    // Never echo payloads, parser diagnostics or upstream error text.
  }
  throw new Failure(status);
}

function publicHit(hit) {
  if (
    !hit ||
    typeof hit.path !== "string" ||
    !hit.path ||
    hit.path.length > 4096 ||
    !Number.isFinite(hit.score) ||
    !Number.isSafeInteger(hit.start_line) ||
    hit.start_line < 0 ||
    !Number.isSafeInteger(hit.end_line) ||
    hit.end_line < hit.start_line ||
    typeof hit.excerpt !== "string"
  )
    throw new Failure(502);
  // Keep the cited filename and lines. Never expose absolute host directory names.
  const path = hit.path.split(/[\\/]/).at(-1);
  if (!path) throw new Failure(502);
  return {
    path,
    score: hit.score,
    start_line: hit.start_line,
    end_line: hit.end_line,
    excerpt: Array.from(hit.excerpt).slice(0, 240).join(""),
  };
}

export function createGateway({
  origin,
  upstream,
  token,
  spaces,
  companion = false,
  now = Date.now,
  request = fetch,
}) {
  const host = checkedOrigin(origin);
  checkedOrigin(upstream);
  if (
    origin === upstream ||
    typeof token !== "string" ||
    !token ||
    !/^\S+$/.test(token) ||
    !Array.isArray(spaces) ||
    !spaces.length ||
    spaces.some((s) => typeof s !== "string" || !s.trim())
  ) {
    throw new Error(
      "Configure a separate cd-server, scoped token and explicit workspace list",
    );
  }
  const allowed = new Set(spaces);
  // Browsers collapse whitespace in native select labels. Never allow two
  // visually identical options to designate different query destinations.
  const labels = new Set(
    [...allowed].map((s) => s.trim().replace(/\s+/g, " ").normalize("NFC")),
  );
  if (labels.size !== allowed.size)
    throw new Error("Workspace labels must be distinct");
  const product = productTitle();
  const companionAsset = companion ? loadCompanion() : null;
  const secure = host.protocol === "https:";
  const cookie = secure ? "__Host-cd-read" : "cd-loopback-read";
  const attributes =
    "Path=/; HttpOnly; SameSite=Strict" + (secure ? "; Secure" : "");
  let pending = null;
  let active = null;

  function revoke() {
    pending = null;
    active?.controller.abort();
    active = null;
  }

  function issueCode() {
    revoke();
    pending = {
      code: randomBytes(18).toString("base64url"),
      until: now() + codeLifetime,
    };
    return pending.code;
  }

  async function upstreamJson(path, signal, data) {
    const result = await request(upstream + path, {
      method: data ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      redirect: "error",
      cache: "no-store",
    });
    if (!result.ok) {
      await result.body?.cancel();
      throw new Failure(
        [401, 403, 429].includes(result.status) ? result.status : 502,
      );
    }
    if (!result.body) throw new Failure(502);
    return readJson(result.body, 512 * 1024, 502);
  }

  async function checkProduct(signal) {
    // This is a compatibility test. The trusted origin is configured by the
    // operator, never by a browser parameter or the health response.
    const response = await request(upstream + "/health", {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw new Failure(502);
    }
    const health = await readJson(response.body, 4096, 502);
    if (
      health.ok !== true ||
      health.product !== product ||
      health.protocol !== "cd.v1"
    ) {
      throw new Failure(502);
    }
  }

  async function membership(signal) {
    // With no keys, cd-server's loopback development mode grants anonymous
    // admin. Reject it even if a host was reconfigured after the session began.
    const probe = await request(upstream + membershipPath, {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    });
    await probe.body?.cancel();
    if (probe.status !== 401) throw new Failure(403);
    const { workspaces } = await upstreamJson(membershipPath, signal);
    if (!Array.isArray(workspaces)) throw new Failure(502);
    const result = [];
    const seen = new Set();
    for (const item of workspaces) {
      if (
        !item ||
        typeof item.workspace_id !== "string" ||
        !item.workspace_id.trim() ||
        seen.has(item.workspace_id) ||
        !["member", "admin"].includes(item.role)
      ) {
        throw new Failure(502);
      }
      seen.add(item.workspace_id);
      if (allowed.has(item.workspace_id))
        result.push({ workspace_id: item.workspace_id, role: item.role });
    }
    if (!result.length) throw new Failure(403);
    return result;
  }

  function checkScope(session, workspaces) {
    // Bind the exact effective roles, independent of server list ordering.
    // Newly granted workspaces require a fresh sign-in as well.
    const scope = JSON.stringify(
      workspaces
        .map((w) => [w.workspace_id, w.role])
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
    if (session.scope && session.scope !== scope) throw new Failure(403);
    session.scope = scope;
  }

  function requireCurrent(session) {
    if (active !== session || !session || now() >= session.expiresAt)
      throw new Failure(401);
  }

  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    );
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    const send = (status, data) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    };
    const path = req.url === "/" ? "/index.html" : req.url;
    let session;
    try {
      if (req.headers.host !== host.host) throw new Failure(403);
      if (req.method === "GET" && companionAsset) {
        const asset = companionAsset(path, escapeTitle(product));
        if (asset) {
          if (path === "/companion/") {
            // React Native Web generates styles at runtime. Only this document
            // permits inline styling and it still forbids inline scripts.
            res.setHeader(
              "Content-Security-Policy",
              "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
            );
          }
          res.setHeader("Content-Type", asset.type);
          return res.end(asset.body);
        }
      }
      if (
        req.method === "GET" &&
        (/^\/(index\.html|app\.js|session-guard\.js|style\.css)$/.test(path) ||
          /^\/assets\/[a-zA-Z0-9_-]+\.(svg|webp|woff2)$/.test(path))
      ) {
        const data = await load(new URL(path.slice(1), publicRoot));
        res.setHeader("Content-Type", types[path.slice(path.lastIndexOf("."))]);
        res.end(
          path === "/index.html"
            ? data
                .toString("utf8")
                .replace(
                  "<!-- companion -->",
                  companionAsset
                    ? '<a class="companion-link" href="/companion/">Open phone layout →</a>'
                    : "",
                )
                .replace("{{product}}", () => escapeTitle(product))
            : data,
        );
        return;
      }
      if (
        !["/api/session", "/api/search", "/api/logout", "/api/watch"].includes(
          path,
        )
      )
        throw new Failure(404);
      const post = req.method === "POST";
      const watch = path === "/api/watch";
      if (
        (watch && post) ||
        (!post && ((!watch && path !== "/api/session") || req.method !== "GET"))
      )
        throw new Failure(405);
      if (
        req.headers["x-contextdesk"] !== "web" ||
        (req.headers.origin !== origin && (post || req.headers.origin)) ||
        (req.headers["sec-fetch-site"] &&
          req.headers["sec-fetch-site"] !== "same-origin")
      ) {
        throw new Failure(403);
      }
      if (
        post &&
        req.headers["content-type"]?.split(";")[0].trim() !== "application/json"
      )
        throw new Failure(415);
      const input = post ? await readJson(req, 8192, 400) : null;
      if (post && path === "/api/session") {
        const code = input.code;
        if (
          !pending ||
          now() >= pending.until ||
          typeof code !== "string" ||
          !/^[a-zA-Z0-9_-]{24}$/.test(code) ||
          !timingSafeEqual(Buffer.from(code), Buffer.from(pending.code))
        )
          throw new Failure(401);
        pending = null; // Consume before the first await so concurrent redemption cannot win.
        session = {
          id: randomBytes(32).toString("base64url"),
          version: randomBytes(16).toString("hex"),
          expiresAt: now() + sessionLifetime,
          controller: new AbortController(),
        };
        active = session;
      } else {
        session = active;
        requireCurrent(session);
        const cookies = (req.headers.cookie || "")
          .split(";")
          .map((s) => s.trim());
        if (
          !cookies.includes(cookie + "=" + session.id) ||
          ((post ||
            watch ||
            req.headers["x-workspace-session"] !== undefined) &&
            req.headers["x-workspace-session"] !== session.version)
        ) {
          session = undefined;
          throw new Failure(401);
        }
      }
      if (path === "/api/logout") {
        revoke();
        res.setHeader(
          "Set-Cookie",
          cookie + "=; " + attributes + "; Max-Age=0",
        );
        return send(204);
      }
      const signal = session.controller.signal;
      await checkProduct(signal);
      requireCurrent(session);
      const workspaces = await membership(signal);
      requireCurrent(session);
      checkScope(session, workspaces);
      if (watch) return send(204);
      if (path === "/api/session") {
        if (post)
          res.setHeader(
            "Set-Cookie",
            cookie +
              "=" +
              session.id +
              "; " +
              attributes +
              "; Max-Age=" +
              sessionLifetime / 1000,
          );
        return send(200, {
          version: session.version,
          upstream,
          expiresAt: session.expiresAt,
          workspaces,
        });
      }
      const { workspace_id, query } = input;
      if (
        typeof query !== "string" ||
        !query.trim() ||
        query.trim().length > 512
      )
        throw new Failure(400);
      const selected = [workspace_id];
      if (input.compare !== undefined) {
        if (
          typeof input.compare !== "string" ||
          !input.compare ||
          input.compare === workspace_id
        )
          throw new Failure(400);
        selected.push(input.compare);
      }
      const authorized = (entries) =>
        selected.every((id) =>
          entries.some((item) => item.workspace_id === id),
        );
      if (!authorized(workspaces)) throw new Failure(403);
      // Dispatch only for this one configured host. A failure or a revocation in
      // either workspace discards both sets. Scores are local to each index.
      const limit = 12 / selected.length;
      const groups = await Promise.all(
        selected.map(async (id) => {
          const payload = await upstreamJson("/v1/search", signal, {
            workspace_id: id,
            query: query.trim(),
            limit,
          });
          requireCurrent(session);
          if (!Array.isArray(payload.hits) || payload.hits.length > limit)
            throw new Failure(502);
          const handles = new Map();
          return payload.hits.map((hit) => {
            const citation = publicHit(hit);
            // Distinguish equal basenames without returning the full paths or
            // providing a stable cross-session fingerprint of a private path.
            if (!handles.has(hit.path)) handles.set(hit.path, handles.size + 1);
            return {
              ...citation,
              workspace_id: id,
              source: handles.get(hit.path),
            };
          });
        }),
      );
      const hits = groups.flat();
      const after = await membership(signal);
      requireCurrent(session);
      checkScope(session, after);
      if (!authorized(after)) throw new Failure(403);
      return send(200, { hits });
    } catch (error) {
      const status = error instanceof Failure ? error.status : 502;
      if (
        session &&
        active === session &&
        ([401, 403].includes(status) ||
          (path === "/api/session" && req.method === "POST"))
      )
        revoke();
      return send(status);
    }
  });
  server.on("close", revoke);
  return { server, issueCode, revoke };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (!process.stderr.isTTY || !process.stdin.isTTY)
    throw new Error("Run from a private interactive terminal");
  const port = Number(process.env.CONTEXTDESK_WEB_PORT || 4312);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid CONTEXTDESK_WEB_PORT");
  const origin =
    process.env.CONTEXTDESK_WEB_ORIGIN || "http://127.0.0.1:" + port;
  const gateway = createGateway({
    origin,
    upstream: process.env.CONTEXTDESK_WEB_UPSTREAM,
    companion: process.env.CONTEXTDESK_WEB_COMPANION === "1",
    token: process.env.CONTEXTDESK_WEB_TOKEN,
    spaces: (process.env.CONTEXTDESK_WEB_SPACES || "")
      .split(",")
      .map((s) => s.trim()),
  });
  gateway.server.listen(port, "127.0.0.1", () => {
    function printCode() {
      process.stderr.write(
        "Single-use code for " +
          origin +
          " (five minutes)  " +
          gateway.issueCode() +
          "\n",
      );
    }
    process.stderr.write(
      "Press Enter to revoke and issue a new code. Press Ctrl+C to stop.\n",
    );
    if (process.env.CONTEXTDESK_WEB_COMPANION === "1") {
      process.stderr.write("Phone layout  " + origin + "/companion/\n");
    }
    printCode();
    createInterface({ input: process.stdin })
      .on("line", printCode)
      .on("close", () => {
        gateway.revoke();
        gateway.server.close();
      });
  });
}
