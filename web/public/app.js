import "./session-guard.js";

const $ = (selector) => document.querySelector(selector);
const text = (selector, value) => {
  $(selector).textContent = value;
};
text("#name", document.title);
for (const host of document.querySelectorAll(".host"))
  host.textContent = location.host;

const space = $("#space");
const query = $("#query");
const compare = $("#compare");
const code = $("#code");
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("workspace-session")
    : null;
const closed = "Your session ended. Sign in again.";
const unavailable = "The server is unavailable. Try again shortly.";
let session;
let expiryTimer;
let current;
let hits = [];

// One active request per tab. Discard superseded reads even if abort races JSON parsing.
function cancel() {
  if (current && !current.keepalive) current.controller.abort();
  current = undefined;
}

async function request(path, payload, version, receive, fail) {
  cancel();
  const controller = new AbortController();
  // A navigation must cancel stale reads without undoing an explicit sign-out.
  const task = { controller, keepalive: path === "logout" };
  current = task;
  const timer = setTimeout(() => controller.abort(), 30000);
  const headers = { "X-ContextDesk": "web" };
  if (payload) headers["Content-Type"] = "application/json";
  if (version) headers["X-Workspace-Session"] = version;
  try {
    const response = await fetch("/api/" + path, {
      method: payload ? "POST" : "GET",
      headers,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      keepalive: task.keepalive,
      body: JSON.stringify(payload),
    });
    if (current !== task) return;
    if (!response.ok) return fail(response.status);
    const data = response.status === 204 ? null : await response.json();
    if (current === task) receive(data);
  } catch {
    if (current === task) fail(0);
  } finally {
    clearTimeout(timer);
    if (current === task) current = undefined;
  }
}

function clearResults() {
  cancel();
  hits = [];
  text("#results", "");
  text("#status", "");
  $("#views").hidden = true;
  $("#welcome").hidden = false;
}

function reset() {
  clearResults();
  clearTimeout(expiryTimer);
  session = undefined;
  window.dispatchEvent(new CustomEvent("cd-session", { detail: null }));
  space.replaceChildren();
  compare.replaceChildren();
  $("#compare-row").hidden = true;
  text("#compare-limit", "");
  code.value = query.value = "";
  text("#scope", "");
  text("#upstream", "");
  text("#role", "");
  text("#expiry", "");
  $("#expiry").removeAttribute("datetime");
  $("#gate").hidden = $("#workspace").hidden = $(".controls").hidden = true;
  $("#pending").hidden = false;
}

function signIn(message = "", retry = false) {
  reset();
  $("#pending").hidden = true;
  $("#gate").hidden = false;
  text("#notice", message);
  $("#retry").hidden = !retry;
  code.focus();
}

function active() {
  if (session && session.expiresAt > Date.now()) return true;
  signIn(closed);
  return false;
}

function armExpiry() {
  clearTimeout(expiryTimer);
  if (active())
    expiryTimer = setTimeout(
      armExpiry,
      Math.min(2147483647, session.expiresAt - Date.now()),
    );
}

function selectSpace() {
  if (!active()) return;
  clearResults();
  query.value = "";
  const selected = session.workspaces.find(
    (entry) => entry.workspace_id === space.value,
  );
  compare.replaceChildren(new Option("None", ""));
  for (const { workspace_id: id } of session.workspaces) {
    if (id !== space.value) compare.add(new Option(id, id));
  }
  $("#compare-row").hidden = !selected || compare.options.length < 2;
  selectComparison();
  query.disabled = $("#search button").disabled = !selected;
  if (!selected) {
    $("#welcome").hidden = true;
    text(
      "#status",
      "No workspaces available. Ask your administrator for access.",
    );
  }
}

function selectComparison() {
  if (!active()) return;
  clearResults();
  query.value = "";
  const selection = [space.value, compare.value]
    .map((id) => session.workspaces.find((entry) => entry.workspace_id === id))
    .filter(Boolean);
  text(
    "#scope",
    selection.map((item) => item.workspace_id).join(" + ") || "None",
  );
  text("#role", selection.map((item) => item.role).join(" + ") || "—");
  text(
    "#compare-limit",
    compare.value ? "6 per workspace · separate rankings" : "Up to 12 passages",
  );
}

function open(data) {
  if (
    !data?.version ||
    typeof data.version !== "string" ||
    !Number.isSafeInteger(data.expiresAt) ||
    !Array.isArray(data.workspaces) ||
    !data.workspaces.every(
      (item) =>
        typeof item?.workspace_id === "string" &&
        item.workspace_id &&
        ["member", "admin"].includes(item.role),
    )
  ) {
    return signIn(unavailable, true);
  }
  session = data;
  window.dispatchEvent(new CustomEvent("cd-session", { detail: data.version }));
  text("#upstream", data.upstream);
  if (!active()) return;
  for (const item of session.workspaces)
    space.add(new Option(item.workspace_id, item.workspace_id));
  space.disabled = !space.options.length;
  const expires = new Date(session.expiresAt);
  $("#expiry").dateTime = expires.toISOString();
  text(
    "#expiry",
    expires.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  );
  $("#pending").hidden = true;
  $("#workspace").hidden = $(".controls").hidden = false;
  selectSpace();
  armExpiry();
  query.focus();
}

function connect(payload, version) {
  reset();
  text("#pending", payload ? "Signing in…" : "Checking browser session…");
  request(
    "session",
    payload,
    version,
    (data) => {
      if (payload) channel?.postMessage("changed");
      open(data);
    },
    (status) => {
      if (status === 401 && !payload) return signIn();
      if ([400, 401, 403].includes(status))
        return signIn("Sign-in failed. Request a new code.");
      signIn(unavailable, true);
    },
  );
}

$("#login").addEventListener("submit", (event) => {
  event.preventDefault();
  const value = code.value.trim();
  if (!/^[A-Za-z0-9_-]{24}$/.test(value))
    return signIn("Enter a valid 24-character code.");
  connect({ code: value });
});
$("#retry").onclick = () => connect();
space.onchange = selectSpace;
compare.onchange = selectComparison;
$("#logout").onclick = () => {
  const version = session?.version;
  reset();
  text("#pending", "Signing out…");
  channel?.postMessage("changed");
  request(
    "logout",
    {},
    version,
    () => signIn("Signed out."),
    (status) => {
      signIn(
        [401, 403].includes(status)
          ? closed
          : "This tab was cleared. Server sign-out could not be confirmed. Close the browser.",
        true,
      );
    },
  );
};

function node(tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
}

function passage(hit, index, expanded) {
  const details = document.createElement("details");
  details.open = expanded;
  const label = document.createElement("summary");
  const range =
    hit.start_line === hit.end_line
      ? "Line " + hit.start_line
      : "Lines " + hit.start_line + "–" + hit.end_line;
  label.append(
    node("span", String(index + 1).padStart(2, "0")),
    node("bdi", hit.path),
    node("small", range),
  );
  details.append(
    label,
    node("blockquote", hit.excerpt),
    node(
      "footer",
      hit.workspace_id +
        " · Source " +
        hit.source +
        " · Match score " +
        hit.score.toFixed(3),
    ),
  );
  return details;
}

function render(bySource) {
  if (!active()) return;
  $("#results").replaceChildren();
  $("#passages").setAttribute("aria-pressed", String(!bySource));
  $("#sources").setAttribute("aria-pressed", String(bySource));
  const files = new Map();
  hits.forEach((hit, index) => {
    const list = $("#results");
    const key = JSON.stringify([hit.workspace_id, hit.source]);
    let row = bySource && files.get(key);
    if (!row) {
      row = document.createElement("li");
      if (bySource)
        row.append(
          node(
            "h2",
            hit.workspace_id + " · " + hit.path + " · Source " + hit.source,
          ),
        );
      list.append(row);
      files.set(key, row);
    }
    row.append(passage(hit, index, !bySource));
  });
  $("#views").hidden = hits.length === 0;
  if (compare.value) {
    const counts = [space.value, compare.value].map((id) => {
      const count = hits.filter((hit) => hit.workspace_id === id).length;
      return id + " · " + count + (count === 1 ? " passage" : " passages");
    });
    return text("#status", counts.join("   /   "));
  }
  text(
    "#status",
    hits.length
      ? hits.length +
          (hits.length === 1 ? " passage" : " passages") +
          " across " +
          files.size +
          (files.size === 1 ? " source" : " sources")
      : "No matches. Try a shorter phrase or select another workspace.",
  );
}

$("#sources").onclick = () => render(true);
$("#passages").onclick = () => render(false);
query.oninput = clearResults;
$("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!active() || !space.value) return;
  const value = query.value.trim();
  clearResults();
  $("#welcome").hidden = true;
  if (!value) return text("#status", "Enter a keyword or phrase.");
  text("#status", "Searching…");
  const payload = { workspace_id: space.value, query: value };
  if (compare.value) payload.compare = compare.value;
  request(
    "search",
    payload,
    session.version,
    (data) => {
      if (!active()) return;
      if (
        !Array.isArray(data?.hits) ||
        !data.hits.every(
          (hit) =>
            [space.value, compare.value]
              .filter(Boolean)
              .includes(hit?.workspace_id) &&
            Number.isSafeInteger(hit.source) &&
            hit.source > 0 &&
            typeof hit?.path === "string" &&
            typeof hit.excerpt === "string" &&
            Number.isFinite(hit.score) &&
            Number.isSafeInteger(hit.start_line) &&
            hit.start_line >= 0 &&
            Number.isSafeInteger(hit.end_line) &&
            hit.end_line >= hit.start_line,
        )
      ) {
        return text("#status", unavailable);
      }
      hits = data.hits;
      render(false);
    },
    (status) => {
      if (status === 401 || status === 403) {
        channel?.postMessage({ revoked: session.version });
        return signIn(closed);
      }
      text(
        "#status",
        compare.value
          ? "Comparison unavailable. Neither workspace is shown. Try each separately."
          : unavailable,
      );
    },
  );
});

if (channel)
  channel.onmessage = ({ data }) => {
    // An old tab may lose access after a new session has replaced its cookie.
    if (data === "changed" || data?.revoked === session?.version)
      signIn(closed);
  };
window.addEventListener("cd-revoke", () => {
  if (session)
    signIn(
      "Session unavailable. Check your connection or sign in again.",
      true,
    );
});
let suspended;
window.addEventListener("pagehide", () => {
  suspended = session?.version;
  reset();
});
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  if (suspended) connect(undefined, suspended);
  else signIn();
  suspended = undefined;
});
document.addEventListener("visibilitychange", () => {
  // session-guard.js separately checks the previous version even on browsers
  // without BroadcastChannel. Never adopt a replacement cookie on resume.
  if (!document.hidden && session) armExpiry();
});
connect();
