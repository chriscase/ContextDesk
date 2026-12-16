import { strict as assert } from "node:assert";
import { test } from "node:test";
import { once } from "node:events";
import { request as http } from "node:http";
import { createGateway } from "./server.mjs";

const origin = "https://workspace.example";
const upstream = "https://knowledge.example";
const config = { origin, upstream, token: "test-token", spaces: ["eng"] };
const sample = {
  score: 1,
  path: "/private/root/access.md",
  start_line: 2,
  end_line: 4,
  excerpt: "Request a seat",
  private: "internal",
};
const space = { workspace_id: "eng", role: "member" };
const query = { workspace_id: "eng", query: "  access " };

const healthy = { ok: true, product: "ContextDesk", protocol: "cd.v1" };
async function harness(
  t,
  handler,
  anon = () => 401,
  compare = false,
  health = healthy,
) {
  let clock = 1234;
  const calls = [];
  const memberships = compare
    ? [space, { workspace_id: "company", role: "member" }]
    : [space];
  const gate = createGateway({
    ...config,
    spaces: compare ? ["eng", "company"] : config.spaces,
    now: () => clock,
    request: async (url, init) => {
      if (!init.headers?.Authorization) {
        if (url === upstream + "/health") {
          assert.equal(init.redirect, "error");
          return Response.json(health);
        }
        assert.equal(url, upstream + "/v1/sync/membership");
        assert.equal(init.method, "GET");
        assert.equal(init.redirect, "error");
        return new Response(null, { status: anon() });
      }
      calls.push({ url, init });
      const result = await handler?.(url, init);
      if (result) return result;
      if (url === upstream + "/v1/sync/membership") {
        return Response.json({
          workspaces: [
            ...memberships.map((entry) => ({ ...entry, api_key: "never" })),
            { workspace_id: "personal", role: "admin" },
          ],
        });
      }
      return Response.json({ hits: [sample] });
    },
  });
  gate.server.listen(0, "127.0.0.1");
  await once(gate.server, "listening");
  t.after(() => {
    gate.revoke();
    gate.server.close();
  });
  const port = gate.server.address().port;
  const code = gate.issueCode();
  const send = (path, body, headers = {}) =>
    new Promise((resolve, reject) => {
      const req = http(
        {
          host: "127.0.0.1",
          port,
          path,
          method: body ? "POST" : "GET",
          headers: {
            Host: "workspace.example",
            Origin: origin,
            "X-ContextDesk": "web",
            "content-type": "application/json",
            ...headers,
          },
        },
        (res) => {
          let data = "";
          res.setEncoding("utf8").on("data", (part) => (data += part));
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, data }),
          );
        },
      );
      req.on("error", reject);
      req.end(body && JSON.stringify(body));
    });
  const login = async (value = code) => {
    const res = await send("/api/session", { code: value });
    assert.equal(res.status, 200);
    const payload = JSON.parse(res.data);
    const cookie = res.headers["set-cookie"][0];
    assert.match(
      cookie,
      /^__Host-cd-read=.+Path=\/; HttpOnly; SameSite=Strict; Secure;/,
    );
    assert.deepEqual(payload.workspaces, memberships);
    assert.ok(!res.data.includes(config.token));
    return {
      Cookie: cookie.split(";")[0],
      "X-Workspace-Session": payload.version,
    };
  };
  return {
    login,
    send,
    code,
    gate,
    calls,
    advance: (ms) => {
      clock += ms;
    },
  };
}

test("requires an explicit allow-list and canonical secure origins outside local development", () => {
  for (const extra of [
    { spaces: [] },
    { token: "" },
    { origin: upstream },
    { upstream: "http://remote.example" },
    { origin: "https://other.example/test" },
    { upstream: "https://user@remote.example" },
  ]) {
    assert.throws(() => createGateway({ ...config, ...extra }));
  }
});

test("requires same origin, application header and one-use code even for a racing client", async (t) => {
  const { send, code, calls } = await harness(t);
  for (const h of [
    { Host: "other.example" },
    { Origin: upstream },
    { "X-ContextDesk": "" },
    { "Sec-Fetch-Site": "cross-site" },
  ]) {
    assert.equal((await send("/api/session", { code }, h)).status, 403);
  }
  assert.equal((await send("/api/session", { code: "no" })).status, 401);
  assert.equal((await send("/api/search", query)).status, 401);
  assert.equal(calls.length, 0);
  const replies = await Promise.all([
    send("/api/session", { code }),
    send("/api/session", { code }),
  ]);
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 401]);
});

test("projects only source filename and citation fields, strips unrequested data and never forwards the browser cookie", async (t) => {
  const { send, login, calls } = await harness(t);
  const auth = await login();
  const res = await send(
    "/api/search",
    { ...query, limit: 999, prompt: "ignored" },
    auth,
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(res.data).hits, [
    {
      score: 1,
      path: "access.md",
      source: 1,
      workspace_id: "eng",
      start_line: 2,
      end_line: 4,
      excerpt: "Request a seat",
    },
  ]);
  assert.deepEqual(
    calls.map((c) => c.url.slice(upstream.length)),
    [
      "/v1/sync/membership",
      "/v1/sync/membership",
      "/v1/search",
      "/v1/sync/membership",
    ],
  );
  assert.deepEqual(JSON.parse(calls[2].init.body), {
    workspace_id: "eng",
    query: "access",
    limit: 12,
  });
  for (const { init } of calls) {
    assert.equal(init.redirect, "error");
    assert.equal(init.headers.Authorization, "Bearer " + config.token);
    assert.equal(init.headers.Cookie, undefined);
  }
  assert.equal((await send("/v1/memory/publish", query, auth)).status, 404);
  assert.equal(
    (await send("/api/search", { ...query, query: "a".repeat(513) }, auth))
      .status,
    400,
  );
  assert.equal(
    (await send("/api/search", { ...query, workspace_id: "personal" }, auth))
      .status,
    403,
  );
  assert.equal(calls.filter((c) => c.url.endsWith("search")).length, 1);
});

test("a revoked membership while search is in flight discards results and clears the session", async (t) => {
  let checks = 0;
  const { send, login } = await harness(t, (url) => {
    if (url.endsWith("membership") && ++checks === 3)
      return Response.json({ workspaces: [] });
  });
  const auth = await login();
  const r = await send("/api/search", query, auth);
  assert.equal(r.status, 403);
  assert.equal(r.data, "");
  assert.equal((await send("/api/session", null, auth)).status, 401);
});

test("sign-out cancels pending results and an old tab cannot use a replacement cookie", async (t) => {
  const started = Promise.withResolvers();
  const done = Promise.withResolvers();
  const { gate, send, login } = await harness(t, (url) => {
    if (url.endsWith("search")) {
      started.resolve();
      return done.promise;
    }
  });
  const auth = await login();
  const result = send("/api/search", query, auth);
  await started.promise;
  const logout = await send("/api/logout", {}, auth);
  assert.equal(logout.status, 204);
  assert.match(logout.headers["set-cookie"][0], /Max-Age=0/);
  const fresh = await login(gate.issueCode());
  done.resolve(Response.json({ hits: [sample] }));
  assert.equal((await result).status, 401);
  assert.equal(
    (await send("/api/logout", {}, { ...auth, Cookie: fresh.Cookie })).status,
    401,
  );
  assert.equal((await send("/api/session", null, fresh)).status, 200);
});

test("expiry applies to both unredeemed codes and active sessions", async (t) => {
  const { advance, gate, send, login, code } = await harness(t);
  advance(300000);
  assert.equal((await send("/api/session", { code })).status, 401);
  const auth = await login(gate.issueCode());
  advance(1800000);
  assert.equal((await send("/api/search", query, auth)).status, 401);
});

test("rejects malformed data and never reflects upstream diagnostics", async (t) => {
  const { send, login } = await harness(
    t,
    (url) =>
      url.endsWith("search") &&
      Response.json({
        hits: [{ ...sample, end_line: -1 }],
        detail: "sensitive",
      }),
  );
  const result = await send("/api/search", query, await login());
  assert.equal(result.status, 502);
  assert.equal(result.data, "");
});

test("refuses anonymous upstream access before sending a token and after a restart", async (t) => {
  let status = 200;
  const { gate, send, login, code, calls } = await harness(
    t,
    undefined,
    () => status,
  );
  assert.equal((await send("/api/session", { code })).status, 403);
  assert.equal(calls.length, 0);
  status = 401;
  const auth = await login(gate.issueCode());
  status = 200;
  assert.equal((await send("/api/search", query, auth)).status, 403);
  assert.equal(calls.length, 1);
  assert.equal((await send("/api/session", null, auth)).status, 401);
});

test("two scoped lookups preserve ordering and opaque file identity under one total budget", async (t) => {
  const { login, send, calls } = await harness(
    t,
    (url) =>
      url.endsWith("search") &&
      Response.json({
        hits: [sample, { ...sample, path: "/elsewhere/access.md" }, sample],
      }),
    undefined,
    true,
  );
  const auth = await login();
  const res = await send("/api/search", { ...query, compare: "company" }, auth);
  assert.equal(res.status, 200);
  const results = JSON.parse(res.data);
  assert.deepEqual(
    results.hits.map((h) => [h.workspace_id, h.source]),
    [
      ["eng", 1],
      ["eng", 2],
      ["eng", 1],
      ["company", 1],
      ["company", 2],
      ["company", 1],
    ],
  );
  assert.ok(!res.data.includes("elsewhere"));
  assert.deepEqual(
    calls
      .filter((c) => c.url.endsWith("search"))
      .map((c) => JSON.parse(c.init.body).limit),
    [6, 6],
  );
});

test("refuses repeated, malformed or disallowed comparisons before searching either space", async (t) => {
  const { login, send, calls } = await harness(t);
  const auth = await login();
  for (const compare of ["eng", ["eng", "company"], null, ""]) {
    assert.equal(
      (await send("/api/search", { ...query, compare }, auth)).status,
      400,
    );
  }
  assert.equal(
    (await send("/api/search", { ...query, compare: "personal" }, auth)).status,
    403,
  );
  assert.equal(calls.filter((c) => c.url.endsWith("search")).length, 0);
});

test("one failed space or lost role drops both sets of excerpts", async (t) => {
  let failure = true;
  let revoke = false;
  const { login, send } = await harness(
    t,
    (url, init) => {
      if (
        url.endsWith("search") &&
        JSON.parse(init.body).workspace_id === "company"
      ) {
        if (failure) return new Response(null, { status: 503 });
        revoke = true;
      }
      if (revoke && url.endsWith("membership"))
        return Response.json({ workspaces: [space] });
    },
    undefined,
    true,
  );
  const auth = await login();
  const compare = () =>
    send("/api/search", { ...query, compare: "company" }, auth);
  const res = await compare();
  assert.equal(res.status, 502);
  assert.equal(res.data, "");
  failure = false;
  const denied = await compare();
  assert.equal(denied.status, 403);
  assert.equal(denied.data, "");
});

test("withholds credentials if public product or protocol no longer matches", async (t) => {
  for (const extra of [
    { ok: false },
    { product: "Different" },
    { protocol: "cd.v2" },
    { detail: "x".repeat(4096) },
  ]) {
    const { send, code, calls } = await harness(
      t,
      undefined,
      undefined,
      false,
      { ...healthy, ...extra },
    );
    const res = await send("/api/session", { code });
    assert.equal(res.status, 502);
    assert.equal(res.data, "");
    assert.equal(calls.length, 0);
  }
});

test("watch requires the current cookie and generation, never renews and detects role drift", async (t) => {
  let admin = false;
  const { login, send, calls } = await harness(
    t,
    (url) =>
      admin &&
      url.endsWith("membership") &&
      Response.json({ workspaces: [{ ...space, role: "admin" }] }),
  );
  const auth = await login();
  assert.equal(
    (await send("/api/watch", null, { Cookie: auth.Cookie })).status,
    401,
  );
  assert.equal((await send("/api/watch", {}, auth)).status, 405);
  const ok = await send("/api/watch", null, auth);
  assert.equal(ok.status, 204);
  assert.equal(ok.data, "");
  assert.equal(ok.headers["set-cookie"], undefined);
  admin = true;
  assert.equal((await send("/api/watch", null, auth)).status, 403);
  assert.equal((await send("/api/search", query, auth)).status, 401);
  assert.equal(calls.filter((c) => c.url.endsWith("/search")).length, 0);
});

test("retiring a role in another space invalidates the whole view before a query", async (t) => {
  let change = false;
  const { login, send, calls } = await harness(
    t,
    (url) =>
      change &&
      url.endsWith("membership") &&
      Response.json({ workspaces: [space] }),
    undefined,
    true,
  );
  const auth = await login();
  change = true;
  const res = await send("/api/search", query, auth);
  assert.equal(res.status, 403);
  assert.equal(res.data, "");
  assert.equal(calls.filter((c) => c.url.endsWith("/search")).length, 0);
});

test("companion assets stay disabled by default", async (t) => {
  const { send } = await harness(t);
  for (const path of [
    "/companion/",
    "/companion/index.html",
    "/metadata.json",
    "/_expo/static/js/web/index-0123456789abcdef0123456789abcdef.js",
  ]) {
    assert.equal((await send(path)).status, 404);
  }
  const html = await send("/");
  assert.equal(html.status, 200);
  assert.ok(!html.data.includes("Open phone layout"));
  assert.ok(!html.headers["content-security-policy"].includes("unsafe-inline"));
});

test("a suspended page cannot adopt a different session on restore", async (t) => {
  const { login, send } = await harness(t);
  const auth = await login();
  const stale = { ...auth, "X-Workspace-Session": "expired" };
  assert.equal((await send("/api/session", null, stale)).status, 401);
  assert.equal((await send("/api/session", null, auth)).status, 200);
  assert.equal(
    (await send("/api/session", null, { Cookie: auth.Cookie })).status,
    200,
  );
});

test("refuses ambiguous workspace labels before either browser can send a query", () => {
  for (const spaces of [
    ["Service desk", "Service  desk"],
    ["Labs", "Labs "],
    ["é", "e\u0301"],
  ])
    assert.throws(() => createGateway({ ...config, spaces }), /distinct/);
});
