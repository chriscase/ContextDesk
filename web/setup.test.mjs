import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setup } from "./setup.mjs";

const posix = { skip: !process.getuid };

function fixture(t) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "cd-web-plan-")));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, 'Sam\'s "manuals" \\ guides');
  const dir = join(base, "operator's desk");
  mkdirSync(root, { mode: 0o700 });
  return { base, root, dir, args: ["--root", root, "--dir", dir] };
}

function reviewId(args) {
  const match = setup(args).match(/--confirm ([a-f0-9]{64})$/);
  assert.ok(match);
  return match[1];
}

test("setup reviews offline and only creates a private, hash-only config on confirmation", posix, (t) => {
  const { root, dir, args } = fixture(t);
  const preview = setup(args);
  assert.match(preview, /Review only/);
  assert.match(preview, /personal · member · watchers off/);
  assert.equal(existsSync(dir), false);
  assert.equal(preview, setup(args));
  const apply = [...args, "--confirm", reviewId(args)];
  const output = setup(apply);
  assert.deepEqual(readdirSync(root), []);
  assert.deepEqual(readdirSync(dir).sort(), ["member.token", "server.toml"]);
  const tokenPath = join(dir, "member.token");
  const configPath = join(dir, "server.toml");
  assert.equal(statSync(dir).mode & 0o777, 0o700);
  assert.equal(statSync(tokenPath).mode & 0o777, 0o600);
  assert.equal(statSync(configPath).mode & 0o777, 0o600);
  const secret = readFileSync(tokenPath, "utf8").trim();
  const config = readFileSync(configPath, "utf8");
  assert.ok(/^[A-Za-z0-9_-]{43}$/.test(secret));
  assert.ok(![preview, output, config].some((text) => text.includes(secret)));
  const hash = createHash("sha256").update(secret).digest("hex");
  assert.ok(config.includes(`keys = [{ key_hash = "${hash}", role = "member" }]`));
  assert.ok(config.includes(`data_dir = ${JSON.stringify(join(dir, "state"))}`));
  assert.ok(config.includes(`roots = [${JSON.stringify(root)}]`));
  assert.match(config, /\[\[workspaces\]\]\nid = "personal"/);
  assert.match(config, /watchers_enabled = false/);
  assert.doesNotMatch(config, /admin|^key\s*=/m);
  assert.match(output, /cd-server --bind 127\.0\.0\.1:8787 --config/);
  assert.match(output, /CONTEXTDESK_WEB_UPSTREAM=http:\/\/127\.0\.0\.1:8787/);
  assert.match(output, /CONTEXTDESK_WEB_SPACES=personal/);
  assert.match(output, /CONTEXTDESK_WEB_TOKEN="\$\(cat '.+member\.token'\)" node web\/server\.mjs/);
  assert.ok(output.includes("operator'\\''s desk"));
  assert.throws(() => setup(apply), /already exists/);
  assert.ok(readFileSync(tokenPath, "utf8").trim() === secret);
});

test("confirmation binds both paths and detects a replaced folder at the same path", posix, (t) => {
  const { args, root, dir, base } = fixture(t);
  const other = join(base, "second");
  mkdirSync(other);
  const confirm = ["--confirm", reviewId(args)];
  assert.throws(() => setup(["--root", other, "--dir", dir, ...confirm]), /does not match/);
  assert.throws(() => setup(["--root", root, "--dir", dir + "-new", ...confirm]), /does not match/);
  renameSync(root, join(base, "old"));
  mkdirSync(root);
  assert.throws(() => setup([...args, ...confirm]), /does not match/);
  assert.throws(() => setup([...args, "--confirm", ""]), /does not match/);
  assert.ok(!existsSync(dir) && !existsSync(dir + "-new"));
});

test("declines indexed paths and aliases, checkouts, unsafe parents and dangling symlinks", posix, (t) => {
  const { base, root, dir, args } = fixture(t);
  const review = (path) => setup(["--root", root, "--dir", path]);
  assert.throws(() => review(join(root, "private")), /indexed folder/);
  const alias = join(base, "alias");
  symlinkSync(root, alias);
  assert.throws(() => review(join(alias, "private")), /indexed folder/);
  const tree = join(base, "source");
  mkdirSync(tree, { mode: 0o700 });
  writeFileSync(join(tree, ".git"), "test checkout marker");
  assert.throws(() => review(join(tree, "private")), /source checkout/);
  const unsafe = join(base, "shared");
  mkdirSync(unsafe);
  chmodSync(unsafe, 0o770);
  assert.throws(() => review(join(unsafe, "private")), /write access/);
  const id = reviewId(args);
  symlinkSync(join(base, "missing"), dir);
  assert.throws(() => setup([...args, "--confirm", id]), /already exists/);
  assert.deepEqual(readdirSync(root), []);
});

test("invalid arguments and missing paths never create setup files", posix, (t) => {
  const { args, dir, base } = fixture(t);
  assert.match(setup([]), /Review first/);
  assert.throws(() => setup([...args, "--root", base]), /Review first/);
  assert.throws(() => setup([...args, "--apply"]), /Review first/);
  assert.throws(() => setup(["--root", dir, "--dir", dir]), /--root/);
  assert.throws(() => setup(["--root", base, "--dir", join(dir, "missing")]), /parent/);
  assert.throws(() => setup(["--root", base, "--dir", "invalid\npath"]), /control/);
  assert.equal(existsSync(dir), false);
});
