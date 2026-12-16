// The operator explicitly enables a trusted Expo export. Never use the request
// pathname to open a file and never serve the dist tree as a static directory.
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const output = fileURLToPath(new URL("../mobile/dist/", import.meta.url));
const fonts = "/assets/node_modules/@expo-google-fonts/inter/";
const entry =
  /<script src="(\/_expo\/static\/js\/web\/index-[a-f0-9]{32}\.js)" defer><\/script>/g;
const invalid = () =>
  new Error(
    "Build the trusted mobile web export with npm run build in mobile/ before enabling the companion.",
  );

export function loadCompanion(directory = output) {
  const root = resolve(directory);
  function asset(name, limit) {
    const file = join(root, name);
    if (realpathSync(file) !== file) throw invalid();
    const stat = statSync(file);
    if (!stat.isFile() || stat.size > limit || !stat.size) throw invalid();
    return readFileSync(file);
  }
  const entries = Array.from(
    asset("index.html", 64 * 1024)
      .toString()
      .matchAll(entry),
  );
  if (entries.length !== 1) throw invalid();
  const script = entries[0][1];
  const bundle = asset(script, 5 * 1024 * 1024);
  if (
    !["contextdesk-companion", "search-v1", "cd-session", "cd-revoke"].every(
      (key) => bundle.includes(key),
    )
  ) {
    throw invalid();
  }
  // Pin this deployment in memory so a concurrent rebuild cannot mix versions.
  // The Expo export is a classic script. Include the session guard in that
  // same response so a missing second script can never disable revalidation.
  const guard = readFileSync(
    new URL("./public/session-guard.js", import.meta.url),
  );
  const assets = new Map([
    [
      script,
      {
        type: "text/javascript; charset=utf-8",
        body: Buffer.concat([guard, Buffer.from("\n"), bundle]),
      },
    ],
  ]);
  for (const family of ["400Regular", "500Medium", "600SemiBold"]) {
    const folder = fonts + family + "/";
    const font = new RegExp("^Inter_" + family + "\\.[a-f0-9]{32}\\.ttf$");
    const names = readdirSync(join(root, folder)).filter((name) =>
      font.test(name),
    );
    if (names.length !== 1) throw invalid();
    const id = folder + names[0];
    assets.set(id, { type: "font/ttf", body: asset(id, 1024 * 1024) });
  }

  // Use a fixed document. Do not forward arbitrary HTML, styles or extra scripts
  // from build output into the gateway's trusted origin.
  return (path, title) =>
    path === "/companion/"
      ? {
          type: "text/html; charset=utf-8",
          body: `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="contextdesk-companion" content="search-v1">
<title>${title} · Companion</title>
<link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
<style>html,body,#root{margin:0;height:100%;background:#0d1018}body{overflow:hidden}#root{display:flex;flex:1}body[hidden]{display:none!important}</style>
<script src="${script}" defer></script>
</head><body><noscript>Enable JavaScript to search your workspace.</noscript><div id="root"></div></body></html>`,
        }
      : assets.get(path);
}
