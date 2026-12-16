// Offline, single-member setup. Never launch a process, read workspace
// contents, probe a port, or accept an existing credential on the command line.
import { createHash, randomBytes } from "node:crypto";
import {
  accessSync, constants, lstatSync, mkdirSync, realpathSync, statSync, writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const usage = `node web/setup.mjs --root FOLDER [--dir NEW_DIRECTORY] [--confirm REVIEW_ID]
Review first. The default new directory is ~/.cd-web. See web/SETUP.md.`;
const bind = "127.0.0.1:8787";
const port = 4312;
const origin = `http://127.0.0.1:${port}`;
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const quote = (value) => "'" + value.replaceAll("'", "'\\''") + "'";
const exists = (path) => lstatSync(path, { throwIfNoEntry: false }) !== undefined;

class SetupError extends Error {}

function checkPath(value) {
  if (!value?.trim() || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}\uFFFD]/u.test(value))
    throw new SetupError("Choose a nonempty path without control characters.");
  return value;
}

// Directory identity catches aliases and replacements between review and apply.
function directory(input, field, permission) {
  try {
    const path = checkPath(realpathSync.native(checkPath(input)));
    const info = statSync(path, { bigint: true });
    if (!info.isDirectory()) throw new Error();
    accessSync(path, permission | constants.X_OK);
    return { path, info, identity: `${info.dev}:${info.ino}:${info.birthtimeNs}` };
  } catch {
    throw new SetupError(`${field} must be an accessible existing directory.`);
  }
}

function validateParent(parent, root) {
  if (parent.info.uid !== BigInt(process.getuid()) || (parent.info.mode & 0o022n))
    throw new SetupError("Use a parent directory you own, without group or public write access.");
  const repo = realpathSync.native(fileURLToPath(new URL("../", import.meta.url)));
  for (let dir = parent.path; ; dir = dirname(dir)) {
    const { dev, ino } = statSync(dir, { bigint: true });
    if (root.info.dev === dev && root.info.ino === ino)
      throw new SetupError("Choose --dir outside the indexed folder.");
    // Worktree markers can be files. An empty reserved .git directory alone
    // does not establish that the parent is a checkout.
    const marker = lstatSync(join(dir, ".git"), { throwIfNoEntry: false });
    if (dir === repo || (marker && (!marker.isDirectory() || exists(join(dir, ".git", "HEAD")))))
      throw new SetupError("Choose --dir outside source checkouts.");
    if (dirname(dir) === dir) break;
  }
}

function parse(args) {
  try {
    const { values, tokens } = parseArgs({
      args,
      tokens: true,
      options: { root: { type: "string" }, dir: { type: "string" }, confirm: { type: "string" } },
    });
    if (!values.root || tokens.length !== Object.keys(values).length) throw new Error();
    return values;
  } catch {
    throw new SetupError(usage);
  }
}

export function setup(args) {
  if (!args.length || (args.length === 1 && args[0] === "--help")) return usage;
  if (!process.getuid) throw new SetupError("Private file modes require a POSIX host.");
  const options = parse(args);
  const root = directory(options.root, "--root", constants.R_OK);
  const target = checkPath(options.dir ?? join(homedir(), ".cd-web"));
  const name = basename(target);
  if (!name || name === "." || name === "..")
    throw new SetupError("--dir must name a new directory.");
  const parent = directory(dirname(target), "The parent of --dir", constants.W_OK);
  validateParent(parent, root);
  const dir = join(parent.path, name);
  if (exists(dir)) throw new SetupError("--dir already exists. Choose a new directory.");

  const config = join(dir, "server.toml");
  const tokenFile = join(dir, "member.token");
  const data = join(dir, "state");
  // JSON string quoting is valid for these control-free TOML basic strings.
  const toml = (hash) => `data_dir = ${JSON.stringify(data)}

[[workspaces]]
id = "personal"
roots = [${JSON.stringify(root.path)}]
watchers_enabled = false
keys = [{ key_hash = "${hash}", role = "member" }]
`;
  const review = `One local workspace · personal · member · watchers off
Indexed folder     ${root.path}
New directory      ${dir} (0700)
Server config      ${config} (0600, SHA-256 verifier only)
New 256-bit token  ${tokenFile} (0600)
State on startup   ${data}
Research server    http://${bind}
Browser gateway    ${origin}
No ports checked. No services started.`;
  const id = sha256(JSON.stringify([1, review, root.identity, parent.identity, toml("")]));
  if (options.confirm === undefined) {
    return `Review only. No files written.\n${review}\n\nTo create these files, run\n` +
      `node web/setup.mjs --root ${quote(root.path)} --dir ${quote(dir)} --confirm ${id}`;
  }
  if (options.confirm !== id)
    throw new SetupError("Review ID does not match. Review again without --confirm.");

  // Exclusive directory creation is the claim. Leave any incomplete directory
  // private and untouched on failure rather than replacing or deleting files.
  mkdirSync(dir, { mode: 0o700 });
  const token = randomBytes(32).toString("base64url");
  const exclusive = { flag: "wx", mode: 0o600, flush: true };
  writeFileSync(tokenFile, token + "\n", exclusive);
  writeFileSync(config, toml(sha256(token)), exclusive);

  return `Created private setup files.\n${review}

Terminal 1 · Start the installed cd-server
cd-server --bind ${bind} --config ${quote(config)} --data-dir ${quote(data)}

Terminal 2 · Only after the first process successfully binds, run privately from the repository
set +x
CONTEXTDESK_WEB_UPSTREAM=http://${bind} CONTEXTDESK_WEB_SPACES=personal CONTEXTDESK_WEB_PORT=${port} CONTEXTDESK_WEB_ORIGIN=${origin} CONTEXTDESK_WEB_TOKEN="$(cat ${quote(tokenFile)})" node web/server.mjs

Open ${origin} and enter the single-use code from terminal 2.`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(setup(process.argv.slice(2)));
  } catch (error) {
    // Do not print raw argv, filesystem details or unexpected exception text.
    console.error(error instanceof SetupError
      ? error.message
      : "Could not prepare the files. Check permissions and review a new directory.");
    process.exitCode = 1;
  }
}
