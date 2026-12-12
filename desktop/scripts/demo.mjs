// Build only the offline reader, then serve on loopback or emit a portable HTML file.
// No dev server, filesystem routes, webview bridge or desktop boot script.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const branding = await readFile(new URL("../../branding.toml", import.meta.url), "utf8");
const product = branding
  .split("[product]")[1]
  ?.split(/^\[/m)[0]
  ?.match(/^name\s*=\s*"([^"]+)"/m)?.[1];
if (!product) throw new Error("Expected product.name in branding.toml");
const standalone = process.argv.includes("--static");
const bundle = await build({
  configFile: false,
  envFile: false,
  publicDir: false,
  root: fileURLToPath(new URL("../src/demo", import.meta.url)),
  logLevel: "warn",
  esbuild: { jsx: "automatic" },
  define: { __SAMPLE_PRODUCT__: JSON.stringify(product) },
  build: {
    write: false,
    assetsInlineLimit: standalone ? () => true : 0,
    modulePreload: !standalone,
  },
});

if (standalone) {
  const chunk = bundle.output.find((entry) => entry.type === "chunk" && entry.isEntry);
  const css = bundle.output.find((entry) => entry.fileName.endsWith(".css"));
  const template = bundle.output.find((entry) => entry.fileName === "index.html");
  if (!chunk || !css || !template || bundle.output.length !== 3) {
    throw new Error("Expected an HTML entry, one script and one fully embedded stylesheet.");
  }
  // Escape HTML raw-text terminators, then authorize only those exact inline
  // blocks. Function replacements preserve literal $& and $1 in bundled code.
  const script = chunk.code.replace(/<\/script/gi, (match) => "<\\/" + match.slice(2));
  const styles = css.source.replace(/<\/style/gi, (match) => "<\\/" + match.slice(2));
  const hash = (text) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
  const policy = `default-src 'none'; script-src ${hash(script)}; style-src ${hash(styles)}; img-src data:; font-src data:; base-uri 'none'; form-action 'none'`;
  const html = template.source
    .replace(
      "<head>",
      () => `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`,
    )
    .replace(
      /<script [^>]*src="[^"]+"[^>]*><\/script>/,
      () => `<script type="module">${script}</script>`,
    )
    .replace(/<link [^>]*rel="stylesheet"[^>]*>/, () => `<style>${styles}</style>`);
  if (!html.includes(script) || !html.includes(styles))
    throw new Error("Failed to inline the demo");
  const file = new URL("../.demo/ContextDesk.html", import.meta.url);
  await mkdir(new URL(".", file), { recursive: true });
  await writeFile(file, html);
  console.log("Offline sample written to", fileURLToPath(file));
} else {
  const types = {
    html: "text/html; charset=utf-8",
    css: "text/css; charset=utf-8",
    js: "text/javascript; charset=utf-8",
    woff2: "font/woff2",
    webp: "image/webp",
    svg: "image/svg+xml",
  };
  const assets = new Map(bundle.output.map((entry) => ["/" + entry.fileName, entry]));
  const server = createServer((req, res) => {
    const entry = assets.get(req.url === "/" ? "/index.html" : req.url);
    if (!entry || (req.method !== "GET" && req.method !== "HEAD")) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": types[entry.fileName.split(".").pop()],
      "Content-Security-Policy":
        "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(entry.type === "chunk" ? entry.code : entry.source);
  });
  const listen = (port) => server.listen(port, "127.0.0.1");
  server.once("error", (error) => {
    if (error.code === "EADDRINUSE") listen(0);
    else throw error;
  });
  server.once("listening", () => {
    console.log(
      `\n  ${product} · Offline sample\n  http://127.0.0.1:${server.address().port}/\n\n  Ctrl+C to stop.\n`,
    );
  });
  listen(1451);
}
