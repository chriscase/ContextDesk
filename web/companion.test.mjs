import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { loadCompanion } from "./companion.mjs";

const hash = "a".repeat(32);
const script = "/_expo/static/js/web/index-" + hash + ".js";
const tag = '<script src="' + script + '" defer></script>';
const valid = "contextdesk-companion search-v1 cd-session cd-revoke";
function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "cd-export-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(name, data) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
  }
  write("index.html", tag + "<script>extra()</script>");
  write(script, valid);
  for (const family of ["400Regular", "500Medium", "600SemiBold"]) {
    write(
      "/assets/node_modules/@expo-google-fonts/inter/" +
        family +
        "/Inter_" +
        family +
        "." +
        hash +
        ".ttf",
      "font",
    );
  }
  return { root, write };
}

test("serve only the approved entry, fixed document and fonts from one build", (t) => {
  const { root, write } = fixture(t);
  write("metadata.json", "private");
  const asset = loadCompanion(root);
  write(script, "new build");
  const doc = asset("/companion/", "Example").body;
  assert.ok(doc.includes(tag) && !doc.includes("extra()"));
  assert.ok(asset(script).body.toString().endsWith(valid));
  assert.ok(asset(script).body.includes("/api/watch"));
  for (const key of [
    "/index.html",
    "/metadata.json",
    script + "?extra",
    "/companion/../index.html",
    "/assets/node_modules/other.js",
  ])
    assert.equal(asset(key), undefined);
});

test("refuse stale, malformed and ambiguous Expo entries", (t) => {
  const { root, write } = fixture(t);
  for (const html of [tag + tag, tag.replace(hash, "../../secret"), ""]) {
    write("index.html", html);
    assert.throws(() => loadCompanion(root), /trusted mobile/);
  }
  write("index.html", tag);
  write(script, "offline export only");
  assert.throws(() => loadCompanion(root), /trusted mobile/);
});

test(
  "refuse a linked JavaScript entry even when its name looks valid",
  { skip: process.platform === "win32" },
  (t) => {
    const { root } = fixture(t);
    const path = join(root, script);
    renameSync(path, path + ".original");
    symlinkSync(path + ".original", path);
    assert.throws(() => loadCompanion(root), /trusted mobile/);
  },
);
